const EmergencyJudgeReassignment = require('../models/EmergencyJudgeReassignment');
const HumanEvaluation = require('../models/HumanEvaluation');
const User = require('../models/User');
const Project = require('../models/Project');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, USER_ROLES } = require('../utils/constants');
const { assertRequired, assertObjectId } = require('../utils/validation');
const { assertNoJudgeConflictOfInterest } = require('./coiService');
const { buildPagination } = require('../utils/pagination');
const queueService = require('./queueService');
const Notification = require('../models/Notification');

/** Kiểm tra user có phải Admin */
const assertAdmin = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('Không tìm thấy người dùng', 'USER_NOT_FOUND');
  }
  if (user.role !== USER_ROLES.ADMIN) {
    throw ApiError.forbidden('Chỉ Admin mới được thực hiện điều chuyển khẩn cấp BGK.', 'INSUFFICIENT_ROLE');
  }
  return user;
};

/** Kiểm tra user có phải Judge và có trong whitelist BGK */
const assertJudge = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('Không tìm thấy người dùng', 'USER_NOT_FOUND');
  }
  if (user.role !== USER_ROLES.JUDGE && user.systemRole !== USER_ROLES.JUDGE) {
    throw ApiError.forbidden('Người dùng không phải vai trò Giám khảo.', 'INVALID_JUDGE_ROLE');
  }
  return user;
};

/** Lấy thông tin user dùng cho thông báo + email */
const getRecipientUser = async (userId) => {
  const user = await User.findById(userId).select('email fullName role systemRole').lean();
  return user;
};

/** Ghi thông báo in-app và đẩy job Email cho một người nhận (không làm hỏng luồng nghiệp vụ) */
const notifyAndEmail = async ({ userId, title, message, link = '', metadata = {} }) => {
  const user = await getRecipientUser(userId);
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
    console.error('[EmergencyReassignment] Tạo Notification thất bại:', error.message);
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
    console.error('[EmergencyReassignment] Đẩy job Email thất bại:', error.message);
  }
  return user;
};

/** Chốt trạng thái cuối: chận thao tác khi đợt đã CLOSED (trừ khi có cờ bypass) */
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

/**
 * Tạo yêu cầu điều chuyển khẩn cấp BGK.
 * Admin chọn dự án của Giám khảo vắng mặt và gán sang Giám khảo dự phòng cùng tiểu ban.
 */
const createEmergencyReassignment = async ({
  projectId,
  originalJudgeId,
  replacementJudgeId,
  evaluationRoundId,
  reason,
  faculty,
  reassignedBy,
  req,
  allowClosedRoundOverride = false,
}) => {
  assertObjectId(projectId, 'projectId');
  assertObjectId(originalJudgeId, 'originalJudgeId');
  assertObjectId(replacementJudgeId, 'replacementJudgeId');
  assertObjectId(evaluationRoundId, 'evaluationRoundId');
  assertRequired(reason, 'reason');

  // Chỉ Admin được điều chuyển
  const admin = await assertAdmin(reassignedBy);

  // Kiểm tra đợt đánh giá tồn tại
  const EvaluationRound = require('../models/EvaluationRound');
  const round = await EvaluationRound.findById(evaluationRoundId);
  if (!round) {
    throw ApiError.notFound('Không tìm thấy đợt đánh giá', 'EVALUATION_ROUND_NOT_FOUND');
  }
  // Chốt trạng thái cuối: chận tạo reassignment trên round đã CLOSED (trừ khi admin bypass)
  await assertRoundNotClosed(evaluationRoundId, allowClosedRoundOverride);

  // Kiểm tra dự án tồn tại
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }

  // Kiểm tra Giám khảo gốc tồn tại và là Judge
  const originalJudge = await assertJudge(originalJudgeId);

  // Kiểm tra Giám khảo dự phòng tồn tại và là Judge
  const replacementJudge = await assertJudge(replacementJudgeId);

  // Không được chọn cùng một người
  if (String(originalJudgeId) === String(replacementJudgeId)) {
    throw ApiError.badRequest(
      'Giám khảo dự phòng không được trùng với Giám khảo bị thay thế.',
      'SAME_JUDGE_REASSIGNMENT',
    );
  }

  // Kiểm tra không có reassignment PENDING đang tồn tại cho dự án/đợt này
  const existingReassignment = await EmergencyJudgeReassignment.findOne({
    projectId,
    evaluationRoundId,
    status: 'PENDING',
  });
  if (existingReassignment) {
    throw ApiError.conflict(
      'Đã có yêu cầu điều chuyển khẩn cấp đang chờ xử lý cho dự án/đợt này.',
      'REASSIGNMENT_PENDING',
    );
  }

  const reassignment = await EmergencyJudgeReassignment.create({
    projectId,
    evaluationRoundId,
    originalJudgeId,
    replacementJudgeId,
    faculty: faculty || '',
    reason,
    reassignedBy: admin._id,
    reassignedAt: new Date(),
    status: 'PENDING',
    draftDataPreserved: false,
  });

  await logAuditAction({
    actor: admin,
    action: AUDIT_ACTIONS.EMERGENCY_REASSIGN_JUDGE,
    targetEntity: AUDIT_ENTITIES.EMERGENCY_JUDGE_REASSIGNMENTS,
    targetId: reassignment._id,
    oldValues: {
      projectId,
      evaluationRoundId,
      originalJudgeId: originalJudge.id,
      originalJudgeName: originalJudge.fullName || originalJudge.email,
      faculty,
    },
    newValues: {
      replacementJudgeId: replacementJudge.id,
      replacementJudgeName: replacementJudge.fullName || replacementJudge.email,
      reason,
      reassignedBy: admin.id,
      reassignedAt: new Date(),
      status: 'PENDING',
      draftDataPreserved: false,
    },
    req,
  });

  return { reassignment, project, originalJudge, replacementJudge, round };
};

/** Hoàn thành điều chuyển: gán phiếu chấm của Giám khảo cũ sang Giám khảo mới (thực thi thật) */
const completeEmergencyReassignment = async ({ reassignmentId, completedBy, preserveDraft, req, allowClosedRoundOverride = false }) => {
  const admin = await assertAdmin(completedBy);
  assertObjectId(reassignmentId, 'reassignmentId');

  const reassignment = await EmergencyJudgeReassignment.findById(reassignmentId);
  if (!reassignment) {
    throw ApiError.notFound('Không tìm thấy yêu cầu điều chuyển khẩn cấp', 'REASSIGNMENT_NOT_FOUND');
  }
  if (reassignment.status !== 'PENDING') {
    throw ApiError.badRequest(
      `Yêu cầu điều chuyển đã ở trạng thái ${reassignment.status}, không thể hoàn thành.`,
      'REASSIGNMENT_NOT_PENDING',
    );
  }
  // Chốt trạng thái cuối: chận hoàn thành reassignment khi round đã CLOSED (trừ khi admin bypass)
  await assertRoundNotClosed(reassignment.evaluationRoundId, allowClosedRoundOverride);

  const [project, originalJudge, replacementJudge, evaluation] = await Promise.all([
    Project.findById(reassignment.projectId),
    User.findById(reassignment.originalJudgeId),
    User.findById(reassignment.replacementJudgeId),
    HumanEvaluation.findOne({
      evaluationRoundId: reassignment.evaluationRoundId,
      projectId: reassignment.projectId,
      evaluatorId: reassignment.originalJudgeId,
    }),
  ]);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }
  if (!originalJudge) {
    throw ApiError.notFound('Không tìm thấy Giám khảo cũ', 'USER_NOT_FOUND');
  }
  if (!replacementJudge) {
    throw ApiError.notFound('Không tìm thấy Giám khảo dự phòng', 'USER_NOT_FOUND');
  }
  if (!evaluation) {
    throw ApiError.notFound('Không tìm thấy phiếu chấm của Giám khảo cũ trên đợt đánh giá này', 'HUMAN_EVALUATION_NOT_FOUND');
  }

  // Giám khảo dự phòng không được trùng với Giám khảo khác đang chấm cùng dự án trong đợt đó
  const conflicting = await HumanEvaluation.findOne({
    evaluationRoundId: reassignment.evaluationRoundId,
    projectId: reassignment.projectId,
    evaluatorId: reassignment.replacementJudgeId,
  });
  if (conflicting) {
    throw ApiError.conflict(
      'Giám khảo dự phòng đã được phân công chấm dự án này trong đợt đánh giá.',
      'REPLACEMENT_JUDGE_ALSO_JUDGING',
    );
  }

  // Kiểm tra xung đột lợi ích (COI) cho Giám khảo mới
  await assertNoJudgeConflictOfInterest({
    projectId: project._id,
    judgeId: replacementJudge._id,
    actor: admin,
    req,
    logAudit: logAuditAction,
  });

  const oldValues = {
    evaluatorId: String(evaluation.evaluatorId),
    scores: evaluation.scores,
    totalScore: evaluation.totalScore,
    status: evaluation.status,
    draftDataPreserved: evaluation.draftDataPreserved,
  };

  // Gán phiếu chấm sang Giám khảo mới và lưu vết Giám khảo cũ
  evaluation.evaluatorId = replacementJudge._id;
  evaluation.reassignmentHistory = evaluation.reassignmentHistory || [];
  evaluation.reassignmentHistory.push({
    action: 'REASSIGNED',
    originalJudgeId: originalJudge._id,
    reassignmentId: reassignment._id,
    at: new Date(),
  });

  if (preserveDraft === true) {
    // Giữ nguyên scores nháp
    reassignment.draftDataPreserved = true;
  } else {
    // Reset điểm nháp về rỗng ở trạng thái DRAFT
    evaluation.scores = [];
    evaluation.totalScore = 0;
    evaluation.status = 'DRAFT';
    evaluation.submittedAt = null;
    reassignment.draftDataPreserved = false;
  }

  try {
    await evaluation.save();
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict(
        'Giám khảo dự phòng đã có phiếu chấm cho dự án này trong đợt này.',
        'REPLACEMENT_JUDGE_ALSO_JUDGING',
      );
    }
    throw error;
  }

  reassignment.status = 'COMPLETED';
  reassignment.completedBy = admin._id;
  reassignment.completedAt = new Date();
  reassignment.reassignmentHistory = reassignment.reassignmentHistory || [];
  reassignment.reassignmentHistory.push({
    action: 'REASSIGNED',
    originalJudgeId: originalJudge._id,
    evaluationId: evaluation._id,
    at: new Date(),
  });
  await reassignment.save();

  await logAuditAction({
    actor: admin,
    action: AUDIT_ACTIONS.COMPLETE_EMERGENCY_REASSIGNMENT,
    targetEntity: AUDIT_ENTITIES.EMERGENCY_JUDGE_REASSIGNMENTS,
    targetId: reassignment._id,
    oldValues: {
      reassignmentId: reassignment._id,
      status: 'PENDING',
      evaluationId: evaluation._id,
      evaluatorId: oldValues.evaluatorId,
    },
    newValues: {
      status: 'COMPLETED',
      completedBy: admin.id,
      completedAt: new Date(),
      evaluationId: evaluation._id,
      evaluatorId: replacementJudge.id,
      originalJudgeId: originalJudge.id,
      draftDataPreserved: reassignment.draftDataPreserved,
    },
    req,
  });

  const projectLabel = project.title || project.code || 'Dự án';
  await Promise.all([
    notifyAndEmail({
      userId: originalJudge._id,
      title: '[Điều chuyển khẩn] Thu hồi phân công chấm điểm',
      message: `Phiếu chấm dự án «${projectLabel}» của Quý Thầy/Cô đã được điều chuyển sang Giám khảo ${replacementJudge.fullName || replacementJudge.email}. Điểm nháp ${
        reassignment.draftDataPreserved ? 'được bảo tồn' : 'được đặt lại về trạng thái dự thảo'
      }.`,
      link: `/judge/evaluations/${evaluation._id}`,
      metadata: { projectId: project.id, evaluationId: evaluation._id, reassignmentId: reassignment.id },
    }),
    notifyAndEmail({
      userId: replacementJudge._id,
      title: '[Phân công khẩn] Nhận chấm điểm bổ sung',
      message: `Ban Tổ chức phân công Quý Thầy/Cô chấm dự án «${projectLabel}» thay cho Giám khảo ${originalJudge.fullName || originalJudge.email}. Điểm nháp ${
        reassignment.draftDataPreserved ? 'được bảo tồn' : 'đã được đặt lại, kính đề nghị chấm lại từ đầu'
      }.`,
      link: `/judge/evaluations/${evaluation._id}`,
      metadata: { projectId: project.id, evaluationId: evaluation._id, reassignmentId: reassignment.id },
    }),
  ]);

  return { reassignment, evaluation, project, originalJudge, replacementJudge };
};

/** Thu hồi điều chuyển khẩn cấp */
const revokeEmergencyReassignment = async ({ reassignmentId, revokedBy, revokeReason, req }) => {
  assertRequired(revokeReason, 'revokeReason');
  assertObjectId(reassignmentId, 'reassignmentId');

  const admin = await assertAdmin(revokedBy);

  const reassignment = await EmergencyJudgeReassignment.findById(reassignmentId);
  if (!reassignment) {
    throw ApiError.notFound('Không tìm thấy yêu cầu điều chuyển khẩn cấp', 'REASSIGNMENT_NOT_FOUND');
  }
  if (reassignment.status === 'REVOKED') {
    throw ApiError.badRequest('Yêu cầu điều chuyển đã được thu hồi trước đó.', 'REASSIGNMENT_ALREADY_REVOKED');
  }

  const [project, originalJudge, replacementJudge, evaluation] = await Promise.all([
    Project.findById(reassignment.projectId),
    User.findById(reassignment.originalJudgeId),
    User.findById(reassignment.replacementJudgeId),
    HumanEvaluation.findOne({
      evaluationRoundId: reassignment.evaluationRoundId,
      projectId: reassignment.projectId,
      evaluatorId: reassignment.replacementJudgeId,
    }),
  ]);

  if (reassignment.status === 'COMPLETED') {
    if (!evaluation) {
      throw ApiError.notFound('Không tìm thấy phiếu chấm của Giám khảo mới để hoàn trả.', 'HUMAN_EVALUATION_NOT_FOUND');
    }
    if (evaluation.status === 'SUBMITTED') {
      throw ApiError.conflict(
        'Phiếu chấm của Giám khảo mới đã được nộp (SUBMITTED), không thể hoàn trả điều chuyển.',
        'EVALUATION_ALREADY_SUBMITTED',
      );
    }
    evaluation.evaluatorId = originalJudge._id;
    evaluation.reassignmentHistory = evaluation.reassignmentHistory || [];
    evaluation.reassignmentHistory.push({
      action: 'REVERTED',
      originalJudgeId: originalJudge._id,
      reassignmentId: reassignment._id,
      at: new Date(),
    });
    try {
      await evaluation.save();
    } catch (error) {
      if (error.code === 11000) {
        throw ApiError.conflict(
          'Không thể hoàn trả vì Giám khảo cũ đã có phiếu chấm khác cho dự án này trong đợt này.',
          'ORIGINAL_JUDGE_ALSO_JUDGING',
        );
      }
      throw error;
    }
  }

  reassignment.status = 'REVOKED';
  reassignment.revokedBy = admin._id;
  reassignment.revokedAt = new Date();
  reassignment.revokeReason = revokeReason;
  reassignment.reassignmentHistory = reassignment.reassignmentHistory || [];
  reassignment.reassignmentHistory.push({
    action: 'REVERTED',
    originalJudgeId: originalJudge._id,
    evaluationId: evaluation ? evaluation._id : null,
    at: new Date(),
  });
  await reassignment.save();

  await logAuditAction({
    actor: admin,
    action: AUDIT_ACTIONS.REVOKE_EMERGENCY_REASSIGNMENT,
    targetEntity: AUDIT_ENTITIES.EMERGENCY_JUDGE_REASSIGNMENTS,
    targetId: reassignment._id,
    oldValues: {
      reassignmentId: reassignment._id,
      status: reassignment.status === 'REVOKED' ? 'REVOKED' : (reassignment.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING'),
      evaluationId: evaluation ? evaluation._id : null,
    },
    newValues: {
      status: 'REVOKED',
      revokedBy: admin.id,
      revokedAt: new Date(),
      revokeReason,
      evaluationId: evaluation ? evaluation._id : null,
      evaluatorId: evaluation ? String(evaluation.evaluatorId) : null,
    },
    req,
  });

  const projectLabel = project ? (project.title || project.code || 'Dự án') : 'Dự án';
  await Promise.all([
    notifyAndEmail({
      userId: originalJudge._id,
      title: '[Thu hồi điều chuyển] Phân công chấm điểm được hoàn trả',
      message: `Việc điều chuyển khẩn cấp cho dự án «${projectLabel}» đã bị thu hồi. Phiếu chấm đã được hoàn trả về Giám khảo ${originalJudge.fullName || originalJudge.email}.`,
      link: evaluation ? `/judge/evaluations/${evaluation._id}` : `/judge/evaluations`,
      metadata: { projectId: project ? project.id : null, reassignmentId: reassignment.id },
    }),
    notifyAndEmail({
      userId: replacementJudge._id,
      title: '[Thu hồi phân công] Chấm điểm khẩn cấp đã bị hủy',
      message: `Phân công chấm dự án «${projectLabel}» đã bị thu hồi và hoàn trả về Giám khảo ${originalJudge.fullName || originalJudge.email}.`,
      link: evaluation ? `/judge/evaluations/${evaluation._id}` : `/judge/evaluations`,
      metadata: { projectId: project ? project.id : null, reassignmentId: reassignment.id },
    }),
  ]);

  return { reassignment, evaluation };
};

/** Lấy danh sách điều chuyển khẩn cấp */
const getEmergencyReassignments = async ({ projectId, status, page = 1, limit = 20 }) => {
  const query = {};
  if (projectId) query.projectId = projectId;
  if (status) query.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(100, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reassignments, total] = await Promise.all([
    EmergencyJudgeReassignment.find(query)
      .populate('projectId', 'code title status level')
      .populate('originalJudgeId', 'email fullName role')
      .populate('replacementJudgeId', 'email fullName role')
      .populate('reassignedBy', 'email fullName role')
      .populate('revokedBy', 'email fullName role')
      .populate('completedBy', 'email fullName role')
      .sort({ reassignedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    EmergencyJudgeReassignment.countDocuments(query),
  ]);

  return {
    reassignments,
    pagination: buildPagination({ page: pageNum, limit: limitNum, total }),
  };
};

module.exports = {
  createEmergencyReassignment,
  completeEmergencyReassignment,
  revokeEmergencyReassignment,
  getEmergencyReassignments,
  assertAdmin,
  assertJudge,
};
