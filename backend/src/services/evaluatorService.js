const { refreshPublishedScore } = require('./evaluationRoundService');
const mongoose = require('mongoose');
const EvaluationRubric = require('../models/EvaluationRubric');
const EvaluationRound = require('../models/EvaluationRound');
const HumanEvaluation = require('../models/HumanEvaluation');
const Project = require('../models/Project');
const ProjectRevision = require('../models/ProjectRevision');
const User = require('../models/User');
const { createAuditLog } = require('../services/auditService');
const ApiError = require('../utils/apiError');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, RUBRIC_STATUS, PROJECT_STATUS, USER_ROLES, USER_STATUS } = require('../utils/constants');
const Notification = require('../models/Notification');
const projectStateMachine = require('../utils/projectStateMachine');
const { assertNoJudgeConflictOfInterest } = require('./coiService');
const { computeRubricMaxTotal, normalizeTo10Scale, computeWeightedTotal } = require('../utils/rubricScore');

const DEVIATION_THRESHOLD = 2.5; // điểm trên thang 10 (đã quy đổi trọng số)

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function assertJudgeAccess(evaluation, userId, isAdmin) {
  if (isAdmin) return;
  if (String(evaluation.evaluatorId) !== String(userId)) {
    throw ApiError.forbidden('Bạn không có quyền truy cập phiếu chấm điểm này.', 'EVALUATION_FORBIDDEN');
  }
}

async function requireNdaAccepted(userId) {
  const user = await User.findById(userId).select('role systemRole ndaAccepted').lean();
  const isJudge = user && (String(user.role || '').toUpperCase() === 'JUDGE' || String(user.systemRole || '').toUpperCase() === 'JUDGE');
  if (isJudge && !user.ndaAccepted) {
    throw ApiError.forbidden('Tài khoản Giám khảo chưa chấp nhận Cam kết Bảo mật Thông tin (NDA). Vui lòng ký NDA trước khi truy cập phiếu chấm điểm.', 'NDA_NOT_ACCEPTED');
  }
}

function normalizeScores(rawScores) {
  if (!Array.isArray(rawScores)) {
    throw ApiError.badRequest('Danh sách điểm không hợp lệ.', 'INVALID_SCORES');
  }
  return rawScores.map((item) => ({
    criterionId: String(item?.criterionId || ''),
    score: item?.score === '' || item?.score === undefined || item?.score === null ? null : Number(item.score),
    comment: typeof item?.comment === 'string' ? item.comment.trim() : '',
  }));
}

async function computeDeviationWarning(evaluation, submittedTotal) {
  const peers = await HumanEvaluation.find({
    evaluationRoundId: evaluation.evaluationRoundId,
    projectId: evaluation.projectId,
    status: 'SUBMITTED',
    _id: { $ne: evaluation._id },
  })
    .select('totalScore evaluatorId')
    .lean();

  if (!peers.length) {
    return { hasDeviationWarning: false, deviationFromAverage: 0, peerAverageScore: null, peerCount: 0 };
  }

  const peerScores = peers.map((item) => Number(item.totalScore || 0));
  const peerAverageScore = round2(peerScores.reduce((sum, score) => sum + score, 0) / peerScores.length);
  const deviationFromAverage = round2(submittedTotal - peerAverageScore);

  return {
    hasDeviationWarning: Math.abs(deviationFromAverage) >= DEVIATION_THRESHOLD,
    deviationFromAverage,
    peerAverageScore,
    peerCount: peers.length,
    threshold: DEVIATION_THRESHOLD,
  };
}

async function getAssignments(userId) {
  if (!isValidObjectId(userId)) {
    throw ApiError.badRequest('ID giám khảo không hợp lệ.', 'INVALID_USER_ID');
  }
  await requireNdaAccepted(userId);

  const assignments = await HumanEvaluation.find({ evaluatorId: userId })
    .populate({
      path: 'projectId',
      select: 'title name code category field status level abstract description attachmentUrl problemStatement solution businessModel',
    })
    .populate({
      path: 'evaluationRoundId',
      select: 'roundNumber roundName status rubricId isActive scoringOpenAt scoringCloseAt',
    })
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean();

  return assignments.map((item) => ({
    ...item,
    isLocked: item.status === 'SUBMITTED',
  }));
}

function scoringWindowAllowsEdit(round, now = new Date()) {
  return Boolean(round?.isActive && round.status === 'OPEN' &&
    (!round.scoringOpenAt || round.scoringOpenAt <= now) &&
    (!round.scoringCloseAt || now <= round.scoringCloseAt));
}

async function getWorkspace(evaluationId, userId, isAdmin = false) {
  if (!isValidObjectId(evaluationId)) {
    throw ApiError.badRequest('ID phiếu chấm điểm không hợp lệ.', 'INVALID_EVALUATION_ID');
  }

  const evaluation = await HumanEvaluation.findById(evaluationId)
    .populate({
      path: 'projectId',
      select: 'title name code category field status level abstract description attachmentUrl problemStatement solution businessModel ownerId',
    })
    .populate({
      path: 'evaluationRoundId',
      select: 'roundNumber roundName status rubricId isActive scoringOpenAt scoringCloseAt',
    });

  if (!evaluation) throw ApiError.notFound('Không tìm thấy phiếu chấm điểm.', 'EVALUATION_NOT_FOUND');
  assertJudgeAccess(evaluation, userId, isAdmin);
  if (!isAdmin) await requireNdaAccepted(userId);

  let project = evaluation.projectId?.toObject() ?? null;
  let projectRevision = null;
  if (evaluation.projectRevisionId) {
    const revision = await ProjectRevision.findOne({
      _id: evaluation.projectRevisionId, projectId: project?._id,
    }).select('versionNumber submittedAt snapshotData').lean();
    if (!revision) throw ApiError.conflict('Không tìm thấy phiên bản hồ sơ đã khóa cho phiếu chấm.', 'EVALUATION_REVISION_MISSING');
    const snapshot = revision.snapshotData || {};
    const title = snapshot.title ?? snapshot.name ?? '';
    const category = snapshot.category ?? snapshot.field ?? '';
    const abstract = snapshot.abstract ?? snapshot.description ?? '';
    const fields = ['attachmentUrl', 'problemStatement', 'solution', 'businessModel'];
    project = {
      ...project, title, name: title, category, field: category, abstract, description: abstract,
      ...Object.fromEntries(fields.map((key) => [key, snapshot[key] ?? ''])),
    };
    const items = snapshot.submissionItems || {};
    const documents = Object.entries({
      reportFile: 'Báo cáo', pitchDeck: 'Pitch deck', poster: 'Poster', demoVideo: 'Video demo',
      sourceCode: 'Mã nguồn', businessModel: 'Mô hình kinh doanh',
    }).map(([key, label]) => ({ url: items[key]?.url, label, fileName: items[key]?.fileName }));
    for (const image of items.productImages || []) {
      documents.push({ url: image.url, label: 'Ảnh sản phẩm', fileName: image.fileName });
    }
    project.documents = documents.filter((file) => /^https?:\/\//i.test(file.url || ''));
    projectRevision = { versionNumber: revision.versionNumber, submittedAt: revision.submittedAt };
  }

  const rubric = await EvaluationRubric.findById(evaluation.rubricVersionId).lean();
  if (!rubric) throw ApiError.notFound('Không tìm thấy bộ tiêu chí chấm điểm.', 'RUBRIC_NOT_FOUND');

  const deviation = (evaluation.status === 'SUBMITTED' || isAdmin) ? await computeDeviationWarning(evaluation, evaluation.totalScore) : null;

  return {
    evaluation: {
      ...evaluation.toObject(),
      projectId: project,
      isLocked: evaluation.status === 'SUBMITTED',
      deviation: (evaluation.status === 'SUBMITTED' || isAdmin) ? deviation : null,
    },
    project,
    rubric,
    meta: {
      rubricStatus: rubric.status,
      rubricVersion: rubric.version,
      projectRevision,
      canEdit: (isAdmin || evaluation.status !== 'SUBMITTED') && scoringWindowAllowsEdit(evaluation.evaluationRoundId),
      requiresFullSubmission: true,
    },
  };
}

function validateScoresAgainstRubric(scores, rubric, actionType) {
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria : [];
  if (!criteria.length) {
    throw ApiError.badRequest('Bộ tiêu chí không có dữ liệu chấm điểm.', 'RUBRIC_EMPTY_CRITERIA');
  }

  const criteriaById = new Map(criteria.map((criterion) => [String(criterion._id), criterion]));
  const incomingById = new Map(scores.map((item) => [item.criterionId, item]));
  const validated = [];

  for (const criterion of criteria) {
    const criterionId = String(criterion._id);
    const item = incomingById.get(criterionId);
    const minScore = Number(criterion.minScore ?? 0);
    const maxScore = Number(criterion.maxScore ?? 10);

    if (!item) {
      if (actionType === 'SUBMIT') {
        throw ApiError.badRequest(`Thiếu điểm cho tiêu chí "${criterion.name}".`, 'CRITERION_SCORE_REQUIRED', {
          criterionId,
        });
      }
      validated.push({ criterionId, score: null, comment: '' });
      continue;
    }

    if (item.comment.length > 2000) {
      throw ApiError.badRequest(`Nhận xét tiêu chí "${criterion.name}" vượt quá 2000 ký tự.`, 'COMMENT_TOO_LONG', {
        criterionId,
      });
    }

    if (item.score == null || item.score === '') {
      if (actionType === 'SUBMIT') {
        throw ApiError.badRequest(`Tiêu chí "${criterion.name}" chưa được chấm điểm.`, 'CRITERION_SCORE_REQUIRED', {
          criterionId,
        });
      }
      validated.push({ criterionId, score: null, comment: item.comment });
      continue;
    }

    if (!Number.isFinite(item.score)) {
      throw ApiError.badRequest(`Điểm của tiêu chí "${criterion.name}" không hợp lệ.`, 'INVALID_SCORE_VALUE', {
        criterionId,
      });
    }

    if (item.score < minScore || item.score > maxScore) {
      throw ApiError.badRequest(
        `Điểm của tiêu chí "${criterion.name}" phải nằm trong khoảng ${minScore}-${maxScore}.`,
        'SCORE_OUT_OF_RANGE',
        { criterionId, minScore, maxScore },
      );
    }


    validated.push({
      criterionId,
      score: item.score,
      comment: item.comment,
    });
  }

  for (const item of scores) {
    if (!criteriaById.has(item.criterionId)) {
      throw ApiError.badRequest('Có tiêu chí không thuộc bộ rubric hiện tại.', 'INVALID_CRITERION', {
        criterionId: item.criterionId,
      });
    }
  }

  return { validated, criteriaById };
}

async function submitEvaluation(evaluationId, body, userId, isAdmin, req) {
  if (!isValidObjectId(evaluationId)) {
    throw ApiError.badRequest('ID phiếu chấm điểm không hợp lệ.', 'INVALID_EVALUATION_ID');
  }

  const evaluation = await HumanEvaluation.findById(evaluationId);
  if (!evaluation) throw ApiError.notFound('Không tìm thấy phiếu chấm điểm.', 'EVALUATION_NOT_FOUND');
  assertJudgeAccess(evaluation, userId, isAdmin);
  if (!isAdmin) await requireNdaAccepted(userId);

  // Bảo mật COI: chặn nộp/lưu phiếu khi giám khảo xung đột lợi ích với dự án
  try {
    await assertNoJudgeConflictOfInterest({
      projectId: evaluation.projectId,
      judgeId: userId,
      actor: { id: userId },
      req,
      logAudit: createAuditLog,
    });
  } catch (error) {
    if (error.code === 'JUDGE_CONFLICT_OF_INTEREST') {
      throw ApiError.forbidden(
        'Xung đột lợi ích (COI): bạn không được nộp phiếu chấm điểm cho dự án này.',
        'COI_BLOCKED'
      );
    }
    throw error;
  }

  if (evaluation.status === 'SUBMITTED' && !isAdmin) {
    throw ApiError.forbidden('Phiếu chấm điểm đã được nộp chính thức và không thể chỉnh sửa.', 'EVALUATION_LOCKED');
  }

  const actionType = String(body?.actionType || 'DRAFT').toUpperCase() === 'SUBMIT' ? 'SUBMIT' : 'DRAFT';
  const generalFeedback = typeof body?.generalFeedback === 'string' ? body.generalFeedback.trim() : evaluation.generalFeedback || '';
  if (generalFeedback.length > 4000) {
    throw ApiError.badRequest('Nhận xét chung vượt quá 4000 ký tự.', 'GENERAL_FEEDBACK_TOO_LONG');
  }
  if (actionType === 'SUBMIT' && !generalFeedback) {
    throw ApiError.badRequest('Vui lòng nhập nhận xét chung trước khi nộp chính thức.', 'GENERAL_FEEDBACK_REQUIRED');
  }

  const rubric = await EvaluationRubric.findById(evaluation.rubricVersionId);
  if (!rubric) throw ApiError.notFound('Không tìm thấy bộ tiêu chí chấm điểm.', 'RUBRIC_NOT_FOUND');
  if (rubric.status !== RUBRIC_STATUS.ACTIVE && rubric.status !== RUBRIC_STATUS.DEPRECATED) {
    // Draft rubric should not be used for official scoring
    throw ApiError.badRequest('Bộ tiêu chí chưa sẵn sàng để chấm điểm.', 'RUBRIC_NOT_READY');
  }

  const evaluationRound = await EvaluationRound.findById(evaluation.evaluationRoundId).select('status isActive scoringOpenAt scoringCloseAt').lean();
  if (!scoringWindowAllowsEdit(evaluationRound)) {
    throw ApiError.forbidden('Vòng đánh giá đã đóng, không thể lưu hoặc nộp phiếu chấm điểm.', 'ROUND_CLOSED');
  }

  const normalizedScores = normalizeScores(body?.scores);
  const { validated } = validateScoresAgainstRubric(normalizedScores, rubric, actionType);
  const maxTotal = computeRubricMaxTotal(rubric);
  const rawTotalScore = computeWeightedTotal(validated.filter((item) => item.score != null), rubric);
  const totalScore = normalizeTo10Scale(rawTotalScore, maxTotal);

  const oldValues = {
    status: evaluation.status,
    totalScore: evaluation.totalScore,
    submittedAt: evaluation.submittedAt,
  };

  evaluation.scores = validated.filter((item) => item.score != null || item.comment).map((item) => ({
    criterionId: item.criterionId,
    score: item.score,
    comment: item.comment,
  }));
  evaluation.totalScore = totalScore;
  evaluation.generalFeedback = generalFeedback;

  let deviation = null;
  if (actionType === 'SUBMIT') {
    evaluation.status = 'SUBMITTED';
    evaluation.submittedAt = new Date();
    deviation = await computeDeviationWarning(evaluation, totalScore);
  } else {
    evaluation.status = 'DRAFT';
    evaluation.submittedAt = null;
  }

  // BR06 optimistic concurrency on evaluation doc (draft/submit)
  const expectedEvalV = body?.expectedVersion ?? body?.__v ?? body?.evaluationVersion;
  const updatePayload = {
    $set: {
      scores: evaluation.scores,
      totalScore: evaluation.totalScore,
      generalFeedback: evaluation.generalFeedback,
      status: evaluation.status,
      submittedAt: evaluation.submittedAt,
    },
    $inc: { __v: 1 },
  };
  if (expectedEvalV !== undefined && expectedEvalV !== null && expectedEvalV !== '') {
    const updatedEval = await HumanEvaluation.findOneAndUpdate(
      { _id: evaluation._id, __v: Number(expectedEvalV) },
      updatePayload,
      { new: true },
    );
    if (!updatedEval) {
      throw ApiError.conflict('Phiếu chấm điểm đã được cập nhật phiên bản khác. Vui lòng tải lại trước khi lưu.', 'EVALUATION_VERSION_CONFLICT', {
        currentVersion: evaluation.__v,
        expectedVersion: Number(expectedEvalV),
      });
    }
    Object.assign(evaluation, updatedEval.toObject ? updatedEval.toObject() : updatedEval);
  } else {
    await evaluation.save();
  }

  let projectStatusUpdated = null;
  let deviationAlertCreated = false;
  if (actionType === 'SUBMIT') {
    const roundEvaluations = await HumanEvaluation.find({
      evaluationRoundId: evaluation.evaluationRoundId,
      projectId: evaluation.projectId,
    }).select('status totalScore').lean();
    const allSubmitted = roundEvaluations.length > 0 && roundEvaluations.every((e) => e.status === 'SUBMITTED');

    await refreshPublishedScore(evaluation.projectId, evaluation.evaluationRoundId);
    if (deviation?.hasDeviationWarning) {
      await Project.updateOne({ _id: evaluation.projectId }, { $set: { needsAdminReview: true, adminReviewReason: `Score deviation ${deviation.deviationFromAverage} (avg ${deviation.peerAverageScore}, threshold ${deviation.threshold})` } }).catch(() => {});
      await createAuditLog({
        userId: null,
        action: AUDIT_ACTIONS.SCORE_OUTLIER_DETECTED,
        targetEntity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS,
        targetId: evaluation._id,
        oldValues: null,
        newValues: {
          projectId: evaluation.projectId,
          evaluationRoundId: evaluation.evaluationRoundId,
          evaluatorId: evaluation.evaluatorId,
          totalScore,
          deviationFromAverage: deviation.deviationFromAverage,
          peerAverageScore: deviation.peerAverageScore,
          threshold: deviation.threshold,
        },
        req,
      });
      try {
        const admins = await User.find({ role: USER_ROLES.ADMIN, status: USER_STATUS.ACTIVE })
          .select('_id')
          .lean();
        await Promise.all(
          admins.map((admin) =>
            Notification.create({
              recipientId: admin._id,
              recipientRole: 'admin',
              title: '[Cảnh báo chuyên môn] Chênh lệch điểm chấm cần rà soát',
              content: `Phiếu chấm «${evaluation._id}» có điểm lệch ${deviation.deviationFromAverage} so với điểm trung bình của các Giám khảo khác (${deviation.peerAverageScore}). Đề nghị Ban Tổ chức xem xét, đối chiếu và xử lý theo quy định.`,
              type: 'warning',
              link: `/admin/evaluations/outliers?projectId=${evaluation.projectId}&roundId=${evaluation.evaluationRoundId}`,
              relatedEvaluationId: evaluation._id,
              relatedProjectId: evaluation.projectId,
            }),
          ),
        );
        deviationAlertCreated = true;
      } catch {}
    }
    if (allSubmitted && !deviation?.hasDeviationWarning) {
      // BR06: atomic project transition to avoid duplicate auto-EVALUATED on concurrent judge submits
      const transitioned = await Project.findOneAndUpdate(
        { _id: evaluation.projectId, status: PROJECT_STATUS.UNDER_MENTORSHIP },
        { $set: { status: PROJECT_STATUS.EVALUATED } },
        { new: false, projection: { status: 1 } }
      ).lean();
      if (transitioned && projectStateMachine.isValidTransition({ currentStatus: transitioned.status, targetStatus: PROJECT_STATUS.EVALUATED })) {
        projectStatusUpdated = { from: transitioned.status, to: PROJECT_STATUS.EVALUATED };
        await createAuditLog({
          userId: null,
          action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS,
          targetEntity: AUDIT_ENTITIES.PROJECTS,
          targetId: evaluation.projectId,
          oldValues: { status: transitioned.status },
          newValues: { status: PROJECT_STATUS.EVALUATED, reason: 'AUTO_ALL_JUDGES_SUBMITTED_NO_OUTLIER', evaluationRoundId: evaluation.evaluationRoundId },
          req,
        });
      }
    }
  }

  const action = actionType === 'SUBMIT' ? AUDIT_ACTIONS.SUBMIT_EVALUATION_SCORE : AUDIT_ACTIONS.SAVE_EVALUATION_DRAFT;
  await createAuditLog({
    userId,
    action,
    targetEntity: AUDIT_ENTITIES.EVALUATION_SUBMISSIONS,
    targetId: evaluation._id,
    oldValues,
    newValues: {
      status: evaluation.status,
      totalScore: evaluation.totalScore,
      submittedAt: evaluation.submittedAt,
      projectId: evaluation.projectId,
      evaluationRoundId: evaluation.evaluationRoundId,
      deviationWarning: deviation?.hasDeviationWarning || false,
      projectStatusUpdated,
      deviationAlertCreated,
    },
    req,
  });

  const populated = await HumanEvaluation.findById(evaluation._id)
    .populate({
      path: 'projectId',
      select: 'title name code category field status level',
    })
    .populate({
      path: 'evaluationRoundId',
      select: 'roundNumber roundName status rubricId isActive scoringOpenAt scoringCloseAt',
    })
    .lean();

  return {
    ...populated,
    isLocked: populated?.status === 'SUBMITTED',
    deviation: populated?.status === 'SUBMITTED' || isAdmin ? deviation : null,
    projectStatusUpdated,
    deviationAlertCreated,
  };
}

async function getEvaluationSummary(evaluationId, userId, isAdmin = false) {
  if (!isValidObjectId(evaluationId)) {
    throw ApiError.badRequest('ID phiếu chấm điểm không hợp lệ.', 'INVALID_EVALUATION_ID');
  }

  const evaluation = await HumanEvaluation.findById(evaluationId).lean();
  if (!evaluation) throw ApiError.notFound('Không tìm thấy phiếu chấm điểm.', 'EVALUATION_NOT_FOUND');
  if (!isAdmin && String(evaluation.evaluatorId) !== String(userId)) {
    throw ApiError.forbidden('Bạn không có quyền xem tổng hợp phiếu này.', 'EVALUATION_FORBIDDEN');
  }

  const peerEvaluations = await HumanEvaluation.find({
    evaluationRoundId: evaluation.evaluationRoundId,
    projectId: evaluation.projectId,
  })
    .select('status totalScore evaluatorId submittedAt')
    .lean();

  const submitted = peerEvaluations.filter((item) => item.status === 'SUBMITTED');
  const canViewPeerStats = isAdmin || evaluation.status === 'SUBMITTED';
  const averageScore = canViewPeerStats && submitted.length
    ? round2(submitted.reduce((sum, item) => sum + Number(item.totalScore || 0), 0) / submitted.length)
    : null;

  return {
    evaluationId: evaluation._id,
    projectId: evaluation.projectId,
    evaluationRoundId: evaluation.evaluationRoundId,
    panelCount: canViewPeerStats ? peerEvaluations.length : null,
    submittedCount: canViewPeerStats ? submitted.length : null,
    draftCount: canViewPeerStats ? (peerEvaluations.length - submitted.length) : null,
    averageScore,
    myStatus: evaluation.status,
    myTotalScore: evaluation.totalScore,
  };
}

// Backward-compatible export name used by existing route wiring
module.exports = {
  getAssignments,
  getWorkspace,
  submitEvaluation,
  getEvaluationSummary,
};
