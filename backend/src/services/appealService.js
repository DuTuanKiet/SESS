const Appeal = require('../models/Appeal');
const HumanEvaluation = require('../models/HumanEvaluation');
const Project = require('../models/Project');
const EvaluationRound = require('../models/EvaluationRound');
const EvaluationRubric = require('../models/EvaluationRubric');
const User = require('../models/User');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, PROJECT_STATUS } = require('../utils/constants');
const ApiError = require('../utils/apiError');
const { buildPagination } = require('../utils/pagination');
const projectMemberService = require('./projectMemberService');
const queueService = require('./queueService');
const Notification = require('../models/Notification');

const APPEAL_CLOSED_STATUSES = ['APPROVED', 'REJECTED', 'RESOLVED'];

const isValidTransition = (from, to) => {
  if (from === 'PENDING') return ['IN_REVIEW', 'APPROVED', 'REJECTED'].includes(to);
  if (from === 'IN_REVIEW') return ['APPROVED', 'REJECTED', 'RESOLVED'].includes(to);
  return false;
};

/** Tính lại totalScore theo trọng số Rubric 100%: sum(score * weight / 100) */
const computeTotalScore = (scores, rubric) => {
  const criteriaMap = new Map();
  for (const criterion of rubric.criteria || []) {
    criteriaMap.set(String(criterion._id), Number(criterion.weight || 0));
  }
  let weightedSum = 0;
  for (const scoreEntry of scores || []) {
    const weight = criteriaMap.get(String(scoreEntry.criterionId)) ?? 0;
    weightedSum += (Number(scoreEntry.score || 0) * weight) / 100;
  }
  return Math.round(weightedSum * 100) / 100;
};

/** Quy đổi điểm thang thô sang thang 10 chuẩn (làm tròn 2 chữ số, clamp 0..10). */
const normalizeTo10Scale = (rawScore, maxTotal) => {
  const score = Number(rawScore || 0);
  if (!Number.isFinite(maxTotal) || maxTotal <= 10) return Math.round(score * 100) / 100;
  const converted = (score / maxTotal) * 10;
  return Math.round(Math.min(10, Math.max(0, converted)) * 100) / 100;
};

/** Lấy maxTotalScore từ rubric (tổng trọng số * điểm tối đa mỗi tiêu chí) */
const getMaxTotalScore = (rubric) => {
  if (!rubric || !rubric.criteria) return 10;
  const maxPerCriterion = rubric.maxScorePerCriterion || 10;
  const totalWeight = rubric.criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0);
  return (totalWeight / 100) * maxPerCriterion;
};

/** Ghi thông báo in-app + đẩy job Email (không làm hỏng luồng nghiệp vụ) */
const notifyAndEmail = async ({ userId, title, message, link = '', metadata = {} }) => {
  const user = await User.findById(userId).select('email fullName role systemRole').lean();
  if (!user) return null;
  const recipientRole = user.systemRole || user.role || 'student';
  try {
    await Notification.create({
      recipientId: user._id,
      recipientRole,
      title,
      content: message,
      type: 'info',
      link,
      metadata,
    });
  } catch (error) {
    console.error('[Appeal] Tạo Notification thất bại:', error.message);
  }
  try {
    await queueService.enqueueGenericEmail({
      to: user.email,
      subject: title,
      text: message,
      html: null,
      userId: user._id,
    });
  } catch (error) {
    console.error('[Appeal] Đẩy job Email thất bại:', error.message);
  }
  return user;
};

/** Validate criterionAdjustments against rubric criteria */
const validateCriterionAdjustments = (criterionAdjustments, rubric) => {
  if (!criterionAdjustments || typeof criterionAdjustments !== 'object' || Array.isArray(criterionAdjustments)) return;
  const validCriterionIds = new Set((rubric.criteria || []).map(c => String(c._id)));
  for (const [criterionId, newScore] of Object.entries(criterionAdjustments)) {
    if (!validCriterionIds.has(String(criterionId))) {
      throw ApiError.badRequest(`Tiêu chí ${criterionId} không tồn tại trong bộ tiêu chí`, 'INVALID_CRITERION_ID');
    }
    const n = Number(newScore);
    if (!Number.isFinite(n) || n < 0) {
      throw ApiError.badRequest(`Điểm cho tiêu chí ${criterionId} không hợp lệ`, 'INVALID_SCORE');
    }
    const criterion = rubric.criteria.find(c => String(c._id) === String(criterionId));
    if (criterion && (n > (criterion.maxScore || 10))) {
      throw ApiError.badRequest(`Điểm cho tiêu chí ${criterionId} vượt quá tối đa ${criterion.maxScore || 10}`, 'SCORE_EXCEEDS_MAX');
    }
  }
};

/** Tính lại finalScore của Project dựa trên các HumanEvaluation đã SUBMITTED */
const recalculateProjectFinalScore = async (projectId) => {
  const evaluations = await HumanEvaluation.find({ projectId, status: 'SUBMITTED' }).select('totalScore').lean();
  if (!evaluations.length) return;
  const avg = evaluations.reduce((sum, e) => sum + (Number(e.totalScore) || 0), 0) / evaluations.length;
  await Project.updateOne({ _id: projectId }, { finalScore: Math.round(avg * 100) / 100 });
};

async function createAppeal({ projectId, evaluationRoundId, roundId, reason, evidenceUrls, evidenceFiles, actor, req }) {
  if (!reason || String(reason).trim().length < 10) {
    throw ApiError.badRequest('Ly do phuc khao toi thieu 10 ky tu.', 'APPEAL_REASON_TOO_SHORT');
  }
  await projectMemberService.assertProjectOwner(projectId, actor.id);
  const project = await Project.findById(projectId).lean();
  if (!project) throw ApiError.notFound('Khong tim thay du an', 'PROJECT_NOT_FOUND');
  const publishedRound = await EvaluationRound.findOne({ isPublished: true }).select('_id').lean().catch(() => null);
  const allowed = [PROJECT_STATUS.EVALUATED, PROJECT_STATUS.COMPLETED, PROJECT_STATUS.APPROVED, PROJECT_STATUS.REJECTED].includes(project.status) || !!publishedRound;
  if (!allowed) {
    throw ApiError.badRequest('Chi duoc gui phuc khao khi du an da duoc danh gia hoac vong thi da cong bo ket qua.', 'APPEAL_NOT_ALLOWED');
  }

  const appeal = await Appeal.create({
    projectId,
    evaluationRoundId: evaluationRoundId || roundId || null,
    submittedBy: actor.id || actor._id,
    reason: String(reason).trim(),
    evidenceUrls: Array.isArray(evidenceFiles) ? evidenceFiles.map((f) => typeof f === 'string' ? f : f?.url || f?.fileUrl).filter(Boolean).slice(0, 10) : (Array.isArray(evidenceUrls) ? evidenceUrls.filter(Boolean).slice(0, 10) : []),
    status: 'PENDING',
  });
  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_APPEAL,
    targetEntity: AUDIT_ENTITIES.APPEALS,
    targetId: appeal._id,
    newValues: { projectId, evaluationRoundId: evaluationRoundId || roundId || null, status: appeal.status },
    req,
  });
  return appeal;
}

async function listAppeals({ status, projectId, page = 1, limit = 20, actor, requireMember = false } = {}) {
  if (requireMember && projectId && actor) await projectMemberService.assertProjectMember(projectId, actor.id);
  const q = {};
  if (status) q.status = status;
  if (projectId) q.projectId = projectId;
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(100, Math.max(1, Number(limit) || 20));
  const [items, total] = await Promise.all([
    Appeal.find(q).sort({ createdAt: -1 }).skip((p - 1) * l).limit(l).populate('projectId', 'code title status').populate('submittedBy', 'fullName email role').populate('reviewedBy', 'fullName email').lean(),
    Appeal.countDocuments(q),
  ]);
  return { items, pagination: buildPagination({ page: p, limit: l, total }) };
}

async function reviewAppeal({ appealId, status, adminResponse, actor, req, adjustedScore, criterionAdjustments, reopenEvaluation }) {
  const allowedStatuses = ['PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'RESOLVED'];
  if (!allowedStatuses.includes(status)) throw ApiError.badRequest('Trang thai phuc khao khong hop le.', 'INVALID_APPEAL_STATUS');
  if (!adminResponse || String(adminResponse).trim().length < 5) throw ApiError.badRequest('Phan hoi Admin la bat buot.', 'APPEAL_RESPONSE_REQUIRED');
  const appeal = await Appeal.findById(appealId);
  if (!appeal) throw ApiError.notFound('Khong tim thay yeu cau phuc khao', 'APPEAL_NOT_FOUND');

  // Máy trạng thái: chặn thao tác trên đơn đã đóng
  if (APPEAL_CLOSED_STATUSES.includes(appeal.status)) {
    throw ApiError.conflict('Don phuc khao da duoc xu ly, khong the thao tac lai.', 'APPEAL_ALREADY_CLOSED');
  }
  // Chặn reset ngược về PENDING
  if (status === 'PENDING') {
    throw ApiError.conflict('Khong the reset phuc khao ve trang thai PENDING.', 'APPEAL_CANNOT_RESET_TO_PENDING');
  }
  // Chặn chuyển trạng thái không theo quy tắc
  if (!isValidTransition(appeal.status, status)) {
    throw ApiError.conflict('Chuyen trang thai phuc khao khong hop le.', 'INVALID_APPEAL_TRANSITION');
  }

  // Nếu APPROVED/RESOLVED và có điều chỉnh điểm: validate TRƯỚC KHI lưu appeal
  let rubric = null;
  let maxTotal = 10;
  if ((status === 'APPROVED' || status === 'RESOLVED') && (criterionAdjustments || adjustedScore !== undefined)) {
    const evaluations = await HumanEvaluation.find({
      projectId: appeal.projectId,
      ...(appeal.evaluationRoundId ? { evaluationRoundId: appeal.evaluationRoundId } : {}),
    }).lean();
    
    if (evaluations.length) {
      // Ưu tiên rubricVersionId từ phiếu chấm đầu tiên
      const firstEval = evaluations[0];
      if (firstEval.rubricVersionId) {
        rubric = await EvaluationRubric.findById(firstEval.rubricVersionId).lean();
      } else if (appeal.evaluationRoundId) {
        const round = await EvaluationRound.findById(appeal.evaluationRoundId).lean();
        if (round?.rubricId) {
          rubric = await EvaluationRubric.findById(round.rubricId).lean();
        }
      }
      maxTotal = getMaxTotalScore(rubric);
    }
    
    // Validate criterionAdjustments
    if (rubric) {
      validateCriterionAdjustments(criterionAdjustments, rubric);
    }
    if (adjustedScore !== undefined) {
      const n = Number(adjustedScore);
      if (!Number.isFinite(n) || n < 0) {
        throw ApiError.badRequest('adjustedScore khong hop le', 'INVALID_ADJUSTED_SCORE');
      }
    }
  }

  const old = { status: appeal.status, adminResponse: appeal.adminResponse };
  appeal.status = status;
  appeal.adminResponse = String(adminResponse).trim();
  appeal.reviewedBy = actor.id || actor._id;
  appeal.reviewedAt = new Date();
  await appeal.save();

  // Khi Admin duyet APPROVED (hoac RESOLVED): cap nhat diem / mo lai phieu chiam neu co yeu cau
  let evaluationResults = [];
  if (status === 'APPROVED' || status === 'RESOLVED') {
    const project = await Project.findById(appeal.projectId).lean();
    
    const evaluations = await HumanEvaluation.find({
      projectId: appeal.projectId,
      ...(appeal.evaluationRoundId ? { evaluationRoundId: appeal.evaluationRoundId } : {}),
    });

    for (const evaluation of evaluations) {
      const oldScores = JSON.parse(JSON.stringify(evaluation.scores));
      const oldTotalScore = evaluation.totalScore;
      let changed = false;

      // Mo lai trang thai DRAFT de Giam khảo chiem lai
      if (reopenEvaluation === true) {
        evaluation.status = 'DRAFT';
        evaluation.submittedAt = null;
        changed = true;
      }

      // Cap nhat diem theo criterionAdjustments hoac adjustedScore
      if (criterionAdjustments && typeof criterionAdjustments === 'object' && !Array.isArray(criterionAdjustments)) {
        for (const [criterionId, newScore] of Object.entries(criterionAdjustments)) {
          const n = Number(newScore);
          if (!Number.isFinite(n) || n < 0) continue;
          const idx = evaluation.scores.findIndex((entry) => String(entry.criterionId) === String(criterionId));
          if (idx >= 0) {
            evaluation.scores[idx].score = n;
          } else {
            evaluation.scores.push({ criterionId, score: n });
          }
          changed = true;
        }
      }

      if (adjustedScore !== undefined) {
        const n = Number(adjustedScore);
        evaluation.totalScore = n;
        changed = true;
      } else if (changed && criterionAdjustments && rubric) {
        evaluation.totalScore = computeTotalScore(evaluation.scores, rubric);
      }

      // Quy đổi totalScore về thang 10
      if (changed && evaluation.status === 'SUBMITTED') {
        evaluation.totalScore = normalizeTo10Scale(evaluation.totalScore, maxTotal);
      }

      if (changed) {
        await evaluation.save();
        evaluationResults.push({
          evaluationId: evaluation._id,
          evaluatorId: evaluation.evaluatorId,
          projectId: evaluation.projectId,
          oldScores,
          oldTotalScore,
          newScores: evaluation.scores,
          newTotalScore: evaluation.totalScore,
          reopened: reopenEvaluation === true,
        });

        await logAuditAction({
          actor,
          action: AUDIT_ACTIONS.REVIEW_APPEAL,
          targetEntity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS,
          targetId: evaluation._id,
          oldValues: { status: evaluation.status === 'DRAFT' && reopenEvaluation === true ? 'SUBMITTED' : evaluation.status, scores: oldScores, totalScore: oldTotalScore },
          newValues: { status: evaluation.status, scores: evaluation.scores, totalScore: evaluation.totalScore, adjustedScore, criterionAdjustments, reopenEvaluation },
          req,
        });
      }
    }

    // Tính lại Project.finalScore sau khi cập nhật các phiếu chấm
    await recalculateProjectFinalScore(appeal.projectId);

    // Thông báo kết quả phúc khảo cho sinh viên
    const projectLabel = project ? (project.title || project.code || 'Dự án') : 'Dự án';
    const resultLabel = status === 'APPROVED' ? 'được chấp thuận' : 'đã hoàn tất xử lý';
    await notifyAndEmail({
      userId: appeal.submittedBy,
      title: `[Kết quả phúc khảo] ${resultLabel.charAt(0).toUpperCase() + resultLabel.slice(1)}`,
      message: `Yêu cầu phúc khảo của nhóm đối với dự án «${projectLabel}» ${resultLabel}. Phản hồi của Ban Tổ chức: ${appeal.adminResponse}. ${
        evaluationResults.length ? `Điểm của ${evaluationResults.length} phiếu chấm đã được cập nhật lại.` : ''
      } Đề nghị nhóm theo dõi kết quả trên hệ thống.`,
      link: `/projects/${appeal.projectId}/appeals/${appeal._id}`,
      metadata: { projectId: appeal.projectId, appealId: appeal.id, status, evaluationResults },
    });
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.REVIEW_APPEAL,
    targetEntity: AUDIT_ENTITIES.APPEALS,
    targetId: appeal._id,
    oldValues: old,
    newValues: { status: appeal.status, adminResponse: appeal.adminResponse, adjustedScore, criterionAdjustments, reopenEvaluation },
    req,
  });

  return { appeal, evaluationResults };
}

module.exports = { createAppeal, listAppeals, reviewAppeal };