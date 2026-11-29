const ScoreOverride = require('../models/ScoreOverride');
const HumanEvaluation = require('../models/HumanEvaluation');
const EvaluationRubric = require('../models/EvaluationRubric');
const Project = require('../models/Project');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, USER_ROLES } = require('../utils/constants');
const { assertRequired, assertObjectId } = require('../utils/validation');
const { buildPagination } = require('../utils/pagination');
const queueService = require('./queueService');
const Notification = require('../models/Notification');

/** Các role được phép thực hiện Score Override */
const OVERRIDE_ALLOWED_ROLES = [USER_ROLES.ADMIN, USER_ROLES.JUDGE];

/** Biên độ điều chỉnh điểm cho phép (tối đa ±2 điểm từ điểm gốc) */
const MAX_OVERRIDE_POINTS = 2;

/** Kiểm tra user có quyền override điểm (Admin hoặc Judge) */
const assertOverridePermission = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('Không tìm thấy người dùng', 'USER_NOT_FOUND');
  }
  if (!OVERRIDE_ALLOWED_ROLES.includes(user.role)) {
    throw ApiError.forbidden(
      'Chỉ Admin hoặc Trưởng tiểu ban (Judge) mới được điều chỉnh điểm số.',
      'INSUFFICIENT_ROLE_FOR_OVERRIDE',
    );
  }
  return user;
};

/** Lấy rubric Active theo rootRubricId */
const getActiveRubric = async (rubricId) => {
  const rubric = await EvaluationRubric.findById(rubricId);
  if (!rubric) {
    throw ApiError.notFound('Không tìm thấy bộ tiêu chí đánh giá', 'RUBRIC_NOT_FOUND');
  }
  const targetRootId = rubric.rootRubricId || rubric._id;
  const activeRubric = await EvaluationRubric.findOne({
    $or: [{ rootRubricId: targetRootId }, { _id: targetRootId }],
    status: 'Active',
  });
  if (!activeRubric) {
    throw ApiError.notFound('Không tìm thấy phiên bản Active của bộ tiêu chí', 'RUBRIC_NOT_ACTIVE');
  }
  return activeRubric;
};

/** Tìm criterion trong rubric theo criterionId */
const findCriterionInRubric = (rubric, criterionId) => {
  const criterion = rubric.criteria.id(criterionId);
  if (!criterion) {
    throw ApiError.notFound('Không tìm thấy tiêu chí con trong bộ tiêu chí', 'CRITERION_NOT_FOUND');
  }
  return criterion;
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

/** Kiểm tra điểm override có nằm trong [minScore, maxScore] của tiêu chí */
const validateOverrideScore = (score, criterion) => {
  const minScore = Number(criterion.minScore ?? 0);
  const maxScore = Number(criterion.maxScore ?? 10);
  if (score < minScore || score > maxScore) {
    throw ApiError.badRequest(
      `Điểm override ${score} nằm ngoài khoảng cho phép [${minScore}, ${maxScore}] của tiêu chí "${criterion.name}"`,
      'OVERRIDE_SCORE_OUT_OF_RANGE',
    );
  }
};

/** Lấy giá trị điểm của một criterion trong mảng scores của phiếu chấm */
const findScoreEntry = (scores, criterionId) => {
  return (scores || []).find((entry) => String(entry.criterionId) === String(criterionId));
};

/** Thông báo in-app + đẩy job Email cho một người nhận (không làm hỏng luồng nghiệp vụ) */
const notifyAndEmail = async ({ userId, title, message, link = '', metadata = {} }) => {
  const user = await User.findById(userId).select('email fullName role systemRole').lean();
  if (!user) return null;
  const recipientRole = user.systemRole || user.role || USER_ROLES.STUDENT;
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
    console.error('[ScoreOverride] Tạo Notification thất bại:', error.message);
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
    console.error('[ScoreOverride] Đẩy job Email thất bại:', error.message);
  }
  return user;
};

/** Kiểm tra đợt đánh giá chưa được đóng (chặn thao tác trên round CLOSED, trừ khi có cờ bypass) */
const assertRoundNotClosed = async (evaluationRoundId, allowClosedRoundOverride = false) => {
  if (!evaluationRoundId) return;
  const EvaluationRound = require('../models/EvaluationRound');
  const round = await EvaluationRound.findById(evaluationRoundId).lean();
  if (round && round.status === 'CLOSED' && !allowClosedRoundOverride) {
    throw ApiError.conflict(
      'Đợt đánh giá đã được đóng, không thể thực hiện thao tác này.',
      'EVALUATION_ROUND_CLOSED',
    );
  }
  return round;
};

/** Tính lại finalScore của Project dựa trên các HumanEvaluation đã SUBMITTED */
const recalculateProjectFinalScore = async (projectId) => {
  const evaluations = await HumanEvaluation.find({ projectId, status: 'SUBMITTED' }).select('totalScore').lean();
  if (!evaluations.length) return;
  const avg = evaluations.reduce((sum, e) => sum + (Number(e.totalScore) || 0), 0) / evaluations.length;
  await Project.updateOne({ _id: projectId }, { finalScore: Math.round(avg * 100) / 100 });
};

/** Tạo Score Override (Admin / Judge điều chỉnh điểm trên phiếu chấm thực) */
const createScoreOverride = async ({
  rubricId,
  criterionId,
  projectId,
  evaluationId,
  evaluationRoundId,
  evaluatorId,
  overriddenScore,
  reason,
  overriddenBy,
  allowClosedRoundOverride = false,
  _req,
}) => {
  assertObjectId(rubricId, 'rubricId');
  assertObjectId(criterionId, 'criterionId');
  assertObjectId(projectId, 'projectId');
  assertRequired(overriddenScore !== undefined ? String(overriddenScore) : undefined, 'overriddenScore');
  assertRequired(reason, 'reason');

  const score = Number(overriddenScore);
  if (!Number.isFinite(score) || score < 0) {
    throw ApiError.badRequest('Điểm số override không hợp lệ', 'INVALID_OVERRIDE_SCORE');
  }

  // Kiểm tra quyền
  const actor = await assertOverridePermission(overriddenBy);

  // Kiểm tra rubric Active
  const activeRubric = await getActiveRubric(rubricId);

  // Kiểm tra criterion tồn tại trong rubric
  const criterion = findCriterionInRubric(activeRubric, criterionId);

  // Kiểm tra điểm override có trong [minScore, maxScore] của tiêu chí
  validateOverrideScore(score, criterion);

  // Kiểm tra project tồn tại
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }

  // Tra cứu chính xác phiếu chấm HumanEvaluation
  let evaluation;
  if (evaluationId) {
    assertObjectId(evaluationId, 'evaluationId');
    evaluation = await HumanEvaluation.findById(evaluationId);
    if (!evaluation) {
      throw ApiError.notFound('Không tìm thấy phiếu chấm', 'HUMAN_EVALUATION_NOT_FOUND');
    }
    if (String(evaluation.projectId) !== String(projectId)) {
      throw ApiError.badRequest('Phiếu chấm không thuộc dự án này', 'EVALUATION_PROJECT_MISMATCH');
    }
  } else {
    assertObjectId(evaluationRoundId, 'evaluationRoundId');
    const effEvaluatorId =
      evaluatorId || (actor.role === USER_ROLES.JUDGE ? overriddenBy : null);
    if (!effEvaluatorId) {
      throw ApiError.badRequest('Thiếu evaluatorId', 'MISSING_EVALUATOR_ID');
    }
    assertObjectId(effEvaluatorId, 'evaluatorId');
    evaluation = await HumanEvaluation.findOne({
      evaluationRoundId,
      projectId,
      evaluatorId: effEvaluatorId,
    });
    if (!evaluation) {
      throw ApiError.notFound('Không tìm thấy phiếu chấm theo project/round/evaluator', 'HUMAN_EVALUATION_NOT_FOUND');
    }
  }

  // Judge chỉ được override phiếu chấm của chính mình
  if (actor.role === USER_ROLES.JUDGE && String(evaluation.evaluatorId) !== String(actor._id)) {
    throw ApiError.forbidden(
      'Giám khảo chỉ được điều chỉnh điểm trên phiếu chấm của chính mình.',
      'FORBIDDEN_OVERRIDE_OWN_EVALUATION',
    );
  }

  // Chốt trạng thái cuối: không cho phép thao tác trên round đã CLOSED (trừ khi admin bypass)
  await assertRoundNotClosed(evaluation.evaluationRoundId, allowClosedRoundOverride);

  // Lấy originalScore trực tiếp từ điểm tiêu chí đang lưu trong DB (không tin client gửi)
  const scoreEntry = findScoreEntry(evaluation.scores, criterionId);
  if (!scoreEntry) {
    throw ApiError.badRequest(
      'Tiêu chí này chưa có điểm lưu trong phiếu chấm, không thể override.',
      'CRITERION_NOT_SCORED',
    );
  }
  const originalScore = Number(scoreEntry.score);

  const overridePoints = score - originalScore;
  if (Math.abs(overridePoints) > MAX_OVERRIDE_POINTS) {
    throw ApiError.badRequest(
      `Điều chỉnh điểm vượt quá giới hạn cho phép (±${MAX_OVERRIDE_POINTS} điểm). Chênh lệch hiện tại: ${overridePoints} điểm.`,
      'OVERRIDE_EXCEEDS_LIMIT',
    );
  }

  // Kiểm tra không có override APPLIED đang tồn tại cho tiêu chí này trên phiếu chấm
  const existingOverride = await ScoreOverride.findOne({
    rubricId: activeRubric._id,
    criterionId,
    projectId,
    evaluationId: evaluation._id,
    status: 'APPLIED',
  });
  if (existingOverride) {
    throw ApiError.conflict(
      'Đã tồn tại bản override điểm cho tiêu chí này trên phiếu chấm này.',
      'OVERRIDE_ALREADY_EXISTS',
    );
  }

  const scoreOverride = await ScoreOverride.create({
    rubricId: activeRubric._id,
    criterionId,
    criterionName: criterion.name,
    projectId,
    evaluationId: evaluation._id,
    evaluatorId: evaluation.evaluatorId,
    originalScore,
    overriddenScore: score,
    overridePoints,
    maxOverridePoints: MAX_OVERRIDE_POINTS,
    reason,
    overriddenBy: actor._id,
    overriddenAt: new Date(),
    status: 'APPLIED',
  });

  // Cập nhật điểm mới vào đúng tiêu chí trong HumanEvaluation.scores và tính lại totalScore
  const oldScores = JSON.parse(JSON.stringify(evaluation.scores));
  const oldTotalScore = evaluation.totalScore;
  const index = evaluation.scores.findIndex((entry) => String(entry.criterionId) === String(criterionId));
  if (index >= 0) {
    evaluation.scores[index].score = score;
  } else {
    evaluation.scores.push({ criterionId, score });
  }
  const rawTotal = computeTotalScore(evaluation.scores, activeRubric);
  const maxTotal = getMaxTotalScore(activeRubric);
  evaluation.totalScore = normalizeTo10Scale(rawTotal, maxTotal);
  await evaluation.save();

  // Tính lại Project.finalScore
  await recalculateProjectFinalScore(projectId);

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_SCORE_OVERRIDE,
    targetEntity: AUDIT_ENTITIES.SCORE_OVERRIDES,
    targetId: scoreOverride._id,
    oldValues: {
      projectId,
      rubricId: activeRubric.id,
      criterionId,
      criterionName: criterion.name,
      originalScore,
      evaluationId: evaluation._id,
      evaluatorId: evaluation.evaluatorId,
      scores: oldScores,
      totalScore: oldTotalScore,
    },
    newValues: {
      overriddenScore: score,
      overridePoints,
      maxOverridePoints: MAX_OVERRIDE_POINTS,
      reason,
      overriddenBy: actor.id,
      overriddenAt: new Date(),
      status: 'APPLIED',
      scores: evaluation.scores,
      totalScore: evaluation.totalScore,
    },
    req: _req,
  });

  // Thông báo + Email cho Giám khảo và Chủ nhiệm dự án
  const judgeUser = await User.findById(evaluation.evaluatorId).select('email fullName role systemRole').lean();
  const leaderUser = project.ownerId ? await User.findById(project.ownerId).select('email fullName role systemRole').lean() : null;
  const projectLabel = project.title || project.code || 'Dự án';
  await Promise.all([
    judgeUser &&
      notifyAndEmail({
        userId: judgeUser._id,
        title: '[Điều chỉnh điểm] Điểm tiêu chí chấm đã được điều chỉnh',
        message: `Điểm tiêu chí «${criterion.name}» của phiếu chấm dự án «${projectLabel}» đã được điều chỉnh từ ${originalScore} thành ${score} bởi ${actor.fullName || actor.email}. Tổng điểm mới: ${evaluation.totalScore}.`,
        link: `/judge/evaluations/${evaluation._id}`,
        metadata: { projectId: project.id, evaluationId: evaluation._id, overrideId: scoreOverride._id, criterionId },
      }),
    leaderUser &&
      notifyAndEmail({
        userId: leaderUser._id,
        title: '[Cảnh báo điều chỉnh] Điểm chấm dự án đã bị thay đổi',
        message: `Điểm phiếu chấm dự án «${projectLabel}» của Giám khảo ${judgeUser ? judgeUser.fullName || judgeUser.email : ''} đã được điều chỉnh (${originalScore} → ${score}). Tổng điểm mới: ${evaluation.totalScore}. Lý do: ${reason}.`,
        link: `/admin/evaluations/${evaluation._id}`,
        metadata: { projectId: project.id, evaluationId: evaluation._id, overrideId: scoreOverride._id, criterionId },
      }),
  ]);

  return { scoreOverride, evaluation, project, rubric: activeRubric, criterion };
};

/** Lấy danh sách override của dự án (hoặc theo rubric) */
const getScoreOverrides = async ({ projectId, rubricId, status, page = 1, limit = 20 }) => {
  const query = {};
  if (projectId) query.projectId = projectId;
  if (rubricId) query.rubricId = rubricId;
  if (status) query.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(100, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [overrides, total] = await Promise.all([
    ScoreOverride.find(query)
      .populate('overriddenBy', 'email fullName role')
      .populate('revokedBy', 'email fullName role')
      .populate('evaluationId', 'projectId evaluatorId status totalScore')
      .sort({ overriddenAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    ScoreOverride.countDocuments(query),
  ]);

  return {
    overrides,
    pagination: buildPagination({ page: pageNum, limit: limitNum, total }),
  };
};

/** Thu hồi (revoke) một Score Override: khôi phục originalScore vào phiếu chấm và tính lại totalScore */
const revokeScoreOverride = async ({ overrideId, revokedBy, revokeReason, req, allowClosedRoundOverride = false }) => {
  assertRequired(revokeReason, 'revokeReason');

  const actor = await assertOverridePermission(revokedBy);

  const scoreOverride = await ScoreOverride.findById(overrideId);
  if (!scoreOverride) {
    throw ApiError.notFound('Không tìm thấy bản override điểm', 'OVERRIDE_NOT_FOUND');
  }
  if (scoreOverride.status !== 'APPLIED') {
    throw ApiError.badRequest(
      `Bản override đã ở trạng thái ${scoreOverride.status}, không thể thu hồi.`,
      'OVERRIDE_NOT_APPLIED',
    );
  }
  // Judge chỉ được thu hồi override do chính mình tạo
  if (actor.role === USER_ROLES.JUDGE && String(scoreOverride.evaluatorId) !== String(actor._id)) {
    throw ApiError.forbidden('Chỉ người tạo bản override mới được thu hồi.', 'FORBIDDEN_REVOKE_OVERRIDE');
  }

  const evaluation = await HumanEvaluation.findById(scoreOverride.evaluationId);
  if (!evaluation) {
    throw ApiError.notFound('Không tìm thấy phiếu chấm liên kết', 'HUMAN_EVALUATION_NOT_FOUND');
  }
  const activeRubric = await EvaluationRubric.findById(scoreOverride.rubricId).lean();
  if (!activeRubric) {
    throw ApiError.notFound('Không tìm thấy bộ tiêu chí liên kết', 'RUBRIC_NOT_FOUND');
  }

  // Chốt trạng thái cuối: không cho phép thu hồi trên round đã CLOSED (trừ khi admin bypass)
  await assertRoundNotClosed(evaluation.evaluationRoundId, allowClosedRoundOverride);

  const oldScores = JSON.parse(JSON.stringify(evaluation.scores));
  const oldTotalScore = evaluation.totalScore;

  // Khôi phục originalScore vào đúng tiêu chí
  const index = evaluation.scores.findIndex((entry) => String(entry.criterionId) === String(scoreOverride.criterionId));
  if (index >= 0) {
    evaluation.scores[index].score = scoreOverride.originalScore;
  } else {
    evaluation.scores.push({ criterionId: scoreOverride.criterionId, score: scoreOverride.originalScore });
  }
  const rawTotal = computeTotalScore(evaluation.scores, activeRubric);
  const maxTotal = getMaxTotalScore(activeRubric);
  evaluation.totalScore = normalizeTo10Scale(rawTotal, maxTotal);
  await evaluation.save();

  // Tính lại Project.finalScore
  await recalculateProjectFinalScore(scoreOverride.projectId);

  scoreOverride.status = 'REVOKED';
  scoreOverride.revokedBy = actor._id;
  scoreOverride.revokedAt = new Date();
  scoreOverride.revokeReason = revokeReason;
  await scoreOverride.save();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.REVOKE_SCORE_OVERRIDE,
    targetEntity: AUDIT_ENTITIES.SCORE_OVERRIDES,
    targetId: scoreOverride._id,
    oldValues: {
      overrideId: scoreOverride._id,
      status: 'APPLIED',
      evaluationId: evaluation._id,
      evaluatorId: evaluation.evaluatorId,
      overriddenScore: scoreOverride.overriddenScore,
      originalScore: scoreOverride.originalScore,
      scores: oldScores,
      totalScore: oldTotalScore,
    },
    newValues: {
      status: 'REVOKED',
      revokedBy: actor.id,
      revokedAt: new Date(),
      revokeReason,
      scores: evaluation.scores,
      totalScore: evaluation.totalScore,
    },
    req,
  });

  // Thông báo + Email cho Giám khảo và Chủ nhiệm dự án
  const judgeUser = await User.findById(evaluation.evaluatorId).select('email fullName role systemRole').lean();
  const project = await Project.findById(scoreOverride.projectId).select('title code ownerId').lean();
  const leaderUser = project && project.ownerId ? await User.findById(project.ownerId).select('email fullName role systemRole').lean() : null;
  const projectLabel = (project && (project.title || project.code)) || 'Dự án';
  await Promise.all([
    judgeUser &&
      notifyAndEmail({
        userId: judgeUser._id,
        title: '[Thu hồi điều chỉnh] Điểm tiêu chí chấm đã được khôi phục',
        message: `Việc điều chỉnh điểm tiêu chí «${scoreOverride.criterionName}» trên dự án «${projectLabel}» đã bị thu hồi. Điểm đã khôi phục về ${scoreOverride.originalScore}; tổng điểm: ${evaluation.totalScore}.`,
        link: `/judge/evaluations/${evaluation._id}`,
        metadata: { projectId: scoreOverride.projectId, evaluationId: evaluation._id, overrideId: scoreOverride._id },
      }),
    leaderUser &&
      notifyAndEmail({
        userId: leaderUser._id,
        title: '[Thu hồi điều chỉnh] Điểm chấm dự án đã được khôi phục',
        message: `Việc điều chỉnh điểm số cho dự án «${projectLabel}» do ${actor.fullName || actor.email} thực hiện đã bị thu hồi. Điểm đã khôi phục về ${scoreOverride.originalScore}; tổng điểm: ${evaluation.totalScore}.`,
        link: `/admin/evaluations/${evaluation._id}`,
        metadata: { projectId: scoreOverride.projectId, evaluationId: evaluation._id, overrideId: scoreOverride._id },
      }),
  ]);

  return { scoreOverride, evaluation, project };
};

module.exports = {
  createScoreOverride,
  getScoreOverrides,
  revokeScoreOverride,
  assertOverridePermission,
  OVERRIDE_ALLOWED_ROLES,
  computeTotalScore,
  normalizeTo10Scale,
};