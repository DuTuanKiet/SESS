const Project = require('../models/Project');
const ProjectRevision = require('../models/ProjectRevision');
const User = require('../models/User');
const EvaluationRound = require('../models/EvaluationRound');
const EvaluationRubric = require('../models/EvaluationRubric');
const HumanEvaluation = require('../models/HumanEvaluation');
const Notification = require('../models/Notification');
const JudgingCouncil = require('../models/JudgingCouncil');
const ApiError = require('../utils/apiError');
const { createAuditLog } = require('./auditService');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, RUBRIC_STATUS, PROJECT_STATUS } = require('../utils/constants');
const { assertNoJudgeConflictOfInterest } = require('./coiService');
const { logAuditAction } = require('../utils/audit');
const { buildPagination } = require('../utils/pagination');
const queueService = require('./queueService');

function isJudgeUser(user) {
  const role = String(user?.role || user?.systemRole || '').toLowerCase();
  return role === 'judge';
}

function ensureObjectId(id, fieldName) {
  if (!id || !String(id).match(/^[0-9a-fA-F]{24}$/)) {
    throw ApiError.badRequest(`${fieldName} không hợp lệ.`, 'INVALID_ID', { field: fieldName });
  }
  return String(id);
}

async function resolveRubricVersion({ rubricVersionId, evaluationRound }) {
  if (rubricVersionId) {
    ensureObjectId(rubricVersionId, 'rubricVersionId');
    const rubric = await EvaluationRubric.findById(rubricVersionId).lean();
    if (!rubric) throw ApiError.notFound('Không tìm thấy rubricVersionId.', 'RUBRIC_NOT_FOUND');
    if (rubric.status !== RUBRIC_STATUS.ACTIVE && rubric.status !== RUBRIC_STATUS.DEPRECATED) {
      throw ApiError.badRequest('Rubric được gán cho phiếu chấm phải là phiên bản hợp lệ (ACTIVE/DEPRECATED).', 'RUBRIC_NOT_READY');
    }
    return rubric;
  }

  if (evaluationRound?.rubricId) {
    const roundRubric = await EvaluationRubric.findById(evaluationRound.rubricId).lean();
    if (roundRubric) return roundRubric;
  }

  const activeRubric = await EvaluationRubric.findOne({ status: RUBRIC_STATUS.ACTIVE }).sort({ updatedAt: -1 }).lean();
  if (!activeRubric) {
    throw ApiError.badRequest('Chưa có bộ tiêu chí ACTIVE để gán cho phiếu chấm.', 'ACTIVE_RUBRIC_NOT_FOUND');
  }
  return activeRubric;
}

function buildJudgeNotificationContent({ project, round, rubric }) {
  const projectLabel = project?.title || project?.name || project?.code || 'Dự án';
  const projectCode = project?.code ? ` (Mã: ${project.code})` : '';
  const roundLabel = round?.roundName ? `${round.roundName}${round.roundNumber ? ` (Vòng ${round.roundNumber})` : ''}` : 'Đợt đánh giá';
  const rubricLabel = rubric?.name ? ` theo bộ tiêu chí «${rubric.name}»${rubric.version ? ` phiên bản ${rubric.version}` : ''}` : '';
  return `Ban Tổ chức phân công Quý Thầy/Cô phụ trách chấm điểm dự án «${projectLabel}»${projectCode} trong ${roundLabel}${rubricLabel}. Kính đề nghị truy cập hệ thống để xác nhận và triển khai chấm điểm đúng tiến độ quy định.`;
}

async function createJudgeNotification({ evaluation, project, round, rubric, force = false }) {
  if (!evaluation?._id || !evaluation?.evaluatorId) return null;

  const link = `/judge/evaluations/${String(evaluation._id)}`;
  const title = '[Phân công chuyên môn] Phân công chấm điểm dự án mới';
  const content = buildJudgeNotificationContent({ project, round, rubric });

  try {
    if (!force) {
      const existingUnread = await Notification.findOne({
        recipientId: evaluation.evaluatorId,
        recipientRole: 'judge',
        relatedEvaluationId: evaluation._id,
        isRead: false,
      }).select('_id').lean();
      if (existingUnread) return existingUnread;
    }

    const notification = await Notification.create({
      recipientId: evaluation.evaluatorId,
      recipientRole: 'judge',
      title,
      content,
      type: 'info',
      isRead: false,
      link,
      relatedEvaluationId: evaluation._id,
      relatedProjectId: project?._id || evaluation.projectId || null,
    });

    // Đẩy job Email thông báo phân công cho Giám khảo
    const evaluatorUser = await User.findById(evaluation.evaluatorId).select('email fullName').lean();
    if (evaluatorUser && evaluatorUser.email) {
      try {
        await queueService.enqueueGenericEmail({
          to: evaluatorUser.email,
          subject: title,
          text: content,
          html: null,
          userId: evaluatorUser._id,
        });
      } catch (error) {
        console.warn('[adminEvaluationService] Đẩy job Email phân công thất bại:', error.message);
      }
    }

    return notification;
  } catch (error) {
    // Assignment must succeed even if notification delivery fails.
    console.warn('[adminEvaluationService] Failed to create judge assignment notification:', error.message);
    return null;
  }
}

async function assertAssignableProject(project) {
  if (!project) throw ApiError.notFound('Không tìm thấy dự án.', 'PROJECT_NOT_FOUND');
  if (project.status === PROJECT_STATUS.DRAFT || project.status === 'CANCELLED') {
    throw ApiError.conflict(
      `Không thể phân công giám khảo cho dự án ở trạng thái ${project.status}.`,
      'PROJECT_NOT_EVALUABLE',
    );
  }
  // Chốt trạng thái cuối: không phân công BGK cho dự án đã kết thúc hoặc bị từ chối
  if (project.status === PROJECT_STATUS.COMPLETED || project.status === PROJECT_STATUS.REJECTED) {
    throw ApiError.conflict(
      `Không thể phân công giám khảo cho dự án đã ở trạng thái ${project.status}.`,
      'PROJECT_TERMINAL_STATE',
    );
  }
}

async function createEvaluationAssignment({ round, project, evaluator, rubric, req, adminUser }) {
  if (round.competitionId && String(round.competitionId) !== String(project.competitionId)) {
    throw ApiError.badRequest('Vòng chấm không thuộc cuộc thi của dự án.', 'EVALUATION_COMPETITION_MISMATCH');
  }
  await assertNoJudgeConflictOfInterest({ projectId: project._id, judgeId: evaluator._id, actor: adminUser, req, logAudit: logAuditAction });

  let evaluation = await HumanEvaluation.findOne({
    evaluationRoundId: round._id,
    projectId: project._id,
    evaluatorId: evaluator._id,
  });

  let created = false;
  let auditOldValues = null;
  if (!evaluation) {
    const revision = await ProjectRevision.findOne({ projectId: project._id, evaluationRoundId: round._id, submittedAt: { $type: 'date' } })
      .sort({ versionNumber: -1 }).select('_id').lean();
    if (!revision) {
      throw ApiError.conflict('Chưa có hồ sơ đã nộp có thể xác minh cho vòng chấm này.', 'EVALUATION_ROUND_REVISION_REQUIRED');
    }
    try {
      evaluation = await HumanEvaluation.create({
        evaluationRoundId: round._id,
        projectId: project._id,
        projectRevisionId: revision._id,
        evaluatorId: evaluator._id,
        rubricVersionId: rubric._id,
        scores: [],
        totalScore: 0,
        generalFeedback: '',
        status: 'DRAFT',
        submittedAt: null,
      });
      created = true;
    } catch (error) {
      if (error.code === 11000) {
        evaluation = await HumanEvaluation.findOne({
          evaluationRoundId: round._id,
          projectId: project._id,
          evaluatorId: evaluator._id,
        });
        if (evaluation) {
          created = false;
        } else {
          throw ApiError.conflict('Giám khảo đã được phân công cho dự án này trong đợt này.', 'JUDGE_ALREADY_ASSIGNED');
        }
      } else {
        throw error;
      }
    }
  } else {
    auditOldValues = { status: evaluation.status, rubricVersionId: evaluation.rubricVersionId };
    if (evaluation.status !== 'SUBMITTED' && String(evaluation.rubricVersionId) !== String(rubric._id)) {
      evaluation.rubricVersionId = rubric._id;
      await evaluation.save();
    }
  }

  await createAuditLog({
    userId: adminUser?._id || adminUser || null,
    action: AUDIT_ACTIONS.ASSIGN_JUDGE_EVALUATION,
    targetEntity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS,
    targetId: evaluation._id,
    oldValues: auditOldValues,
    newValues: {
      evaluationRoundId: round._id,
      projectId: project._id,
      evaluatorId: evaluator._id,
      rubricVersionId: rubric._id,
      evaluationStatus: evaluation.status,
      created,
    },
    req,
  });

  await createJudgeNotification({ evaluation, project, round, rubric });

  const populated = await HumanEvaluation.findById(evaluation._id)
    .populate({ path: 'projectId', select: 'title name code status level category field' })
    .populate({ path: 'evaluatorId', select: 'fullName name email role systemRole' })
    .populate({ path: 'evaluationRoundId', select: 'roundNumber roundName status rubricId' })
    .populate({ path: 'rubricVersionId', select: 'name version status totalWeight' })
    .lean();

  return { evaluation: populated, created };
}

/**
 * Phân công một Giám khảo cho một Dự án trong một Đợt đánh giá.
 * Chặn dự án DRAFT/CANCELLED, bắt lỗi trùng khóa 11000 -> 409, gửi Notification + Email.
 */
const assignJudgeToProject = async ({
  _adminId,
  adminUser = null,
  evaluationRoundId,
  projectId,
  evaluatorId,
  rubricVersionId,
  req = null,
}) => {
  ensureObjectId(evaluationRoundId, 'evaluationRoundId');
  ensureObjectId(projectId, 'projectId');
  ensureObjectId(evaluatorId, 'evaluatorId');

  const [round, project, evaluator] = await Promise.all([
    EvaluationRound.findById(evaluationRoundId),
    Project.findById(projectId),
    User.findById(evaluatorId),
  ]);

  if (!round) throw ApiError.notFound('Không tìm thấy đợt đánh giá.', 'EVALUATION_ROUND_NOT_FOUND');
  if (round.status !== 'OPEN') {
    throw ApiError.badRequest('Chỉ có thể phân công giám khảo khi đợt đánh giá đang OPEN.', 'EVALUATION_ROUND_CLOSED');
  }
  await assertAssignableProject(project);
  if (!evaluator) throw ApiError.notFound('Không tìm thấy giám khảo.', 'JUDGE_NOT_FOUND');
  if (!isJudgeUser(evaluator)) {
    throw ApiError.badRequest('Người được phân công phải có vai trò giám khảo.', 'INVALID_JUDGE_ROLE');
  }

  const rubric = await resolveRubricVersion({ rubricVersionId, evaluationRound: round });
  const result = await createEvaluationAssignment({ round, project, evaluator, rubric, req, adminUser });

  return { evaluation: result.evaluation, created: result.created, notificationId: null };
};

/**
 * Phân công hàng loạt danh sách projectIds và judgeIds trong 1 vòng thi.
 * Chặn dự án DRAFT/CANCELLED, bắt lỗi 11000 -> 409 rõ ràng, gửi Notification + Email mỗi phân công thành công.
 */
const bulkAssignJudges = async ({
  _adminId,
  adminUser = null,
  evaluationRoundId,
  projectIds = [],
  judgeIds = [],
  rubricVersionId,
  councilId,
  req = null,
}) => {
  ensureObjectId(evaluationRoundId, 'evaluationRoundId');
  if (!Array.isArray(projectIds) || !projectIds.length) {
    throw ApiError.badRequest('Thiếu danh sách projectIds.', 'MISSING_PROJECT_IDS');
  }
  if (!Array.isArray(judgeIds) || (!judgeIds.length && !councilId)) {
    throw ApiError.badRequest('Thiếu danh sách judgeIds.', 'MISSING_JUDGE_IDS');
  }

  const round = await EvaluationRound.findById(evaluationRoundId);
  if (!round) throw ApiError.notFound('Không tìm thấy đợt đánh giá.', 'EVALUATION_ROUND_NOT_FOUND');
  if (round.status !== 'OPEN') {
    throw ApiError.badRequest('Chỉ có thể phân công khi đợt đánh giá đang OPEN.', 'EVALUATION_ROUND_CLOSED');
  }

  const rubric = await resolveRubricVersion({ rubricVersionId, evaluationRound: round });

  const validProjects = [];
  const validJudges = [];
  const errors = [];

  for (const pid of projectIds) {
    ensureObjectId(pid, 'projectId');
    const project = await Project.findById(pid);
    if (!project) {
      errors.push({ projectId: pid, reason: 'PROJECT_NOT_FOUND' });
      continue;
    }
    if (project.status === PROJECT_STATUS.DRAFT || project.status === 'CANCELLED' || project.status === PROJECT_STATUS.COMPLETED || project.status === PROJECT_STATUS.REJECTED) {
      errors.push({ projectId: pid, reason: 'PROJECT_NOT_EVALUABLE', status: project.status });
      continue;
    }
    validProjects.push(project);
  }

  for (const jid of judgeIds) {
    ensureObjectId(jid, 'judgeId');
    const evaluator = await User.findById(jid);
    if (!evaluator || !isJudgeUser(evaluator)) {
      errors.push({ judgeId: jid, reason: 'INVALID_JUDGE_ROLE' });
      continue;
    }
    validJudges.push(evaluator);
  }

  // Nếu Admin chọn Hội đồng Giám khảo: lấy toàn bộ thành viên (chair/secretary/members)
  // ánh xạ sang User._id có role judge và gán làm danh sách giám khảo của đợt chấm.
  if (councilId) {
    ensureObjectId(councilId, 'councilId');
    const council = await JudgingCouncil.findById(councilId).lean();
    if (!council) throw ApiError.notFound('Không tìm thấy Hội đồng Giám khảo.', 'COUNCIL_NOT_FOUND');
    const memberEmails = [...new Set([council.chairEmail, council.secretaryEmail, ...(council.memberEmails || [])])].filter(Boolean);
    if (memberEmails.length) {
      const councilUsers = await User.find({
        email: { $in: memberEmails },
        $or: [{ role: 'judge' }, { systemRole: 'judge' }],
      }).lean();
      if (!councilUsers.length) {
        throw ApiError.badRequest(
          'Hội đồng Giám khảo chưa có thành viên nào có vai trò Giám khảo trong hệ thống.',
          'COUNCIL_NO_JUDGES'
        );
      }
      for (const councilJudge of councilUsers) {
        if (!validJudges.some((v) => String(v._id) === String(councilJudge._id))) {
          validJudges.push(councilJudge);
        }
      }
    }
  }

  if (!validJudges.length) {
    throw ApiError.badRequest('Thiếu danh sách judgeIds.', 'MISSING_JUDGE_IDS');
  }

  const assigned = [];
  const conflicts = [];

  for (const project of validProjects) {
    for (const evaluator of validJudges) {
      try {
        const result = await createEvaluationAssignment({ round, project, evaluator, rubric, req, adminUser });
        assigned.push({
          projectId: project._id,
          projectCode: project.code || project.title || project.name,
          judgeId: evaluator._id,
          judgeName: evaluator.fullName || evaluator.email,
          evaluationId: result.evaluation._id,
          created: result.created,
        });
      } catch (error) {
        if (error.code === 11000 || error.code === 'JUDGE_ALREADY_ASSIGNED') {
          conflicts.push({ projectId: project._id, judgeId: evaluator._id });
          continue;
        }
        if (error.isOperational) {
          errors.push({ projectId: project._id, judgeId: evaluator._id, reason: error.message });
          continue;
        }
        throw error;
      }
    }
  }

  if (conflicts.length) {
    throw ApiError.conflict(
      'Một số phân công bị trùng khóa (giám khảo đã có phiếu chấm cho dự án trong đợt này).',
      'JUDGE_ALREADY_ASSIGNED',
      { conflicts, assigned },
    );
  }

  return { assigned, conflicts, errors, totalAssigned: assigned.length, evaluationRoundId: round._id };
};

const listRoundAssignments = async (evaluationRoundId) => {
  ensureObjectId(evaluationRoundId, 'evaluationRoundId');
  const items = await HumanEvaluation.find({ evaluationRoundId })
    .populate({ path: 'projectId', select: 'title name code status level' })
    .populate({ path: 'evaluatorId', select: 'fullName name email role systemRole' })
    .populate({ path: 'rubricVersionId', select: 'name version status' })
    .sort({ updatedAt: -1 })
    .lean();
  return items;
};

/**
 * Tổng hợp kết quả vòng thi: tiến độ chấm, bảng điểm trung bình & xếp hạng dự án,
 * các dự án có độ lệch điểm lớn giữa các Giám khảo.
 */
const getRoundResults = async (evaluationRoundId) => {
  ensureObjectId(evaluationRoundId, 'evaluationRoundId');
  const round = await EvaluationRound.findById(evaluationRoundId).lean();
  if (!round) throw ApiError.notFound('Không tìm thấy đợt đánh giá.', 'EVALUATION_ROUND_NOT_FOUND');

  const evaluations = await HumanEvaluation.find({ evaluationRoundId })
    .populate({ path: 'projectId', select: 'title name code status' })
    .populate({ path: 'evaluatorId', select: 'fullName email' })
    .lean();

  const totalAssigned = evaluations.length;
  const submittedCount = evaluations.filter((e) => e.status === 'SUBMITTED').length;
  const draftCount = evaluations.filter((e) => e.status === 'DRAFT').length;

  const byProject = new Map();
  for (const e of evaluations) {
    if (!e.projectId) continue;
    const key = String(e.projectId._id);
    if (!byProject.has(key)) byProject.set(key, { project: e.projectId, scores: [] });
    if (e.status === 'SUBMITTED' && Number.isFinite(e.totalScore)) {
      byProject.get(key).scores.push({
        evaluatorId: e.evaluatorId._id || e.evaluatorId,
        evaluatorName: e.evaluatorId.fullName || e.evaluatorId.email,
        score: e.totalScore,
      });
    }
  }

  const rankings = [];
  const deviationCases = [];
  for (const { project, scores } of byProject.values()) {
    const judgeCount = scores.length;
    const averageScore = judgeCount
      ? Math.round((scores.reduce((sum, x) => sum + x.score, 0) / judgeCount) * 100) / 100
      : 0;
    rankings.push({
      projectId: project._id,
      project: { code: project.code, title: project.title || project.name, status: project.status },
      averageScore,
      submittedCount: judgeCount,
      judgeCount,
    });
    if (judgeCount >= 2) {
      const maxScore = Math.max(...scores.map((x) => x.score));
      const minScore = Math.min(...scores.map((x) => x.score));
      const deviation = Math.round((maxScore - minScore) * 100) / 100;
      if (deviation > 3) {
        deviationCases.push({
          projectId: project._id,
          project: { code: project.code, title: project.title || project.name, status: project.status },
          deviation,
          maxScore,
          minScore,
          evaluations: scores,
        });
      }
    }
  }

  rankings.sort((a, b) => b.averageScore - a.averageScore || String(a.project.code || '').localeCompare(String(b.project.code || '')));
  rankings.forEach((r, index) => { r.rank = index + 1; });

  return {
    round: { id: round._id, roundName: round.roundName, roundNumber: round.roundNumber, status: round.status },
    totalAssigned,
    submittedCount,
    draftCount,
    rankings,
    deviationCases,
  };
};

/**
 * Danh sách toàn bộ phiếu chấm HumanEvaluation (phân trang + lọc).
 */
const listEvaluations = async ({
  page = 1,
  limit = 20,
  evaluationRoundId,
  projectId,
  evaluatorId,
  status,
  hasDeviation,
} = {}) => {
  const q = {};
  if (evaluationRoundId) q.evaluationRoundId = evaluationRoundId;
  if (projectId) q.projectId = projectId;
  if (evaluatorId) q.evaluatorId = evaluatorId;
  if (status) q.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(500, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [evaluations, total] = await Promise.all([
    HumanEvaluation.find(q)
      .populate({ path: 'projectId', select: 'title name code status' })
      .populate({ path: 'evaluatorId', select: 'fullName email role systemRole' })
      .populate({ path: 'evaluationRoundId', select: 'competitionId roundNumber roundName status' })
      .populate({ path: 'rubricVersionId', select: 'name version' })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    HumanEvaluation.countDocuments(q),
  ]);

  let resultEvaluations = evaluations;
  if (hasDeviation === 'true' || hasDeviation === true) {
    const submitted = await HumanEvaluation.find({ status: 'SUBMITTED' }).lean();
    const byProject = new Map();
    for (const e of submitted) {
      const key = String(e.projectId);
      if (!byProject.has(key)) byProject.set(key, []);
      if (Number.isFinite(e.totalScore)) byProject.get(key).push(e.totalScore);
    }
    const deviatedProjectIds = new Set();
    for (const [projectIdKey, scores] of byProject) {
      if (scores.length >= 2) {
        const deviation = Math.max(...scores) - Math.min(...scores);
        if (deviation > 3) deviatedProjectIds.add(projectIdKey);
      }
    }
    resultEvaluations = evaluations.filter((e) => deviatedProjectIds.has(String(e.projectId)));
  }

  const finalTotal = hasDeviation === 'true' || hasDeviation === true ? resultEvaluations.length : total;

  return {
    evaluations: resultEvaluations,
    pagination: buildPagination({ page: pageNum, limit: limitNum, total: finalTotal }),
  };
};

module.exports = {
  assignJudgeToProject,
  bulkAssignJudges,
  listRoundAssignments,
  getRoundResults,
  listEvaluations,
};
