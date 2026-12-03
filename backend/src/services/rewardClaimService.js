const RewardClaim = require('../models/RewardClaim');
const Project = require('../models/Project');
const User = require('../models/User');
const projectService = require('./projectService');
const notificationService = require('./notificationService');
const queueService = require('./queueService');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_TARGETS } = require('../utils/constants');

function assertEligibleForRewardClaim(project) {
  if (project.status !== 'COMPLETED') {
    throw ApiError.forbidden('Chỉ dự án đã hoàn thành mới được kê khai nhận thưởng.', 'PROJECT_NOT_COMPLETED');
  }
  if (!project.award?.rank || !project.award?.prizeName) {
    throw ApiError.forbidden('Dự án chưa có thông tin giải thưởng hợp lệ.', 'PROJECT_HAS_NO_VALID_AWARD');
  }
}

async function getRewardClaim({ projectId, userId }) {
  const project = await projectService.verifyProjectOwner(userId, projectId);
  assertEligibleForRewardClaim(project);
  const rewardClaim = await RewardClaim.findOne({ projectId, submittedBy: userId }).lean();
  return { rewardClaim };
}

async function saveRewardClaim({ projectId, userId, payload }) {
  const project = await projectService.verifyProjectOwner(userId, projectId);
  assertEligibleForRewardClaim(project);

  const existing = await RewardClaim.findOne({ projectId, submittedBy: userId }).lean();
  if (existing && ['APPROVED', 'PAID'].includes(String(existing.status).toUpperCase())) {
    throw ApiError.conflict('Yêu cầu nhận thưởng đã được duyệt hoặc thanh toán, không thể thay đổi.', 'REWARD_CLAIM_LOCKED');
  }

  const submittedAt = new Date();
  const rewardClaim = await RewardClaim.findOneAndUpdate(
    { projectId, submittedBy: userId },
    {
      $set: {
        status: 'PENDING',
        bankName: payload.bankName,
        accountNumber: payload.accountNumber,
        accountHolder: payload.accountHolder,
        taxCode: payload.taxCode || '',
        idCardNumber: payload.idCardNumber || '',
        note: payload.note || '',
        submittedAt,
      },
      $setOnInsert: { projectId, submittedBy: userId },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();

  return { rewardClaim };
}

/** Admin: danh sách yêu cầu nhận thưởng (lọc status, phân trang) */
async function listAdminRewardClaims({ page = 1, limit = 20, status } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;
  const q = {};
  if (status) q.status = String(status).toUpperCase();
  const [items, total] = await Promise.all([
    RewardClaim.find(q)
      .populate('projectId', 'code title name status award')
      .populate('submittedBy', 'fullName email studentId role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    RewardClaim.countDocuments(q),
  ]);
  return {
    records: items.map((claim) => ({
      ...claim,
      awardRank: claim.awardRank || claim.projectId?.award?.rank || '',
      prizeName: claim.prizeName || claim.projectId?.award?.prizeName || '',
      cashAmount: claim.cashAmount ?? claim.projectId?.award?.cashAmount ?? null,
    })),
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalRecords: total,
    },
  };
}

/** Admin: duyệt yêu cầu nhận thưởng (APPROVED / REJECTED / PAID) */
async function reviewRewardClaim({ claimId, status, reviewNote, actor, req }) {
  const validStatuses = ['APPROVED', 'REJECTED', 'PAID'];
  if (!validStatuses.includes(String(status).toUpperCase())) {
    throw ApiError.badRequest('Trạng thái duyệt không hợp lệ', 'INVALID_REVIEW_STATUS');
  }

  const rewardClaim = await RewardClaim.findById(claimId);
  if (!rewardClaim) throw ApiError.notFound('Không tìm thấy yêu cầu nhận thưởng', 'REWARD_CLAIM_NOT_FOUND');

  const previousStatus = rewardClaim.status;
  rewardClaim.status = String(status).toUpperCase();
  rewardClaim.reviewedBy = actor.id;
  rewardClaim.reviewedAt = new Date();
  rewardClaim.reviewNote = String(reviewNote ?? '').trim();
  await rewardClaim.save();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.REVIEW_REWARD_CLAIM,
    targetEntity: AUDIT_TARGETS.REWARD_CLAIM,
    targetId: rewardClaim._id,
    oldValues: { status: previousStatus },
    newValues: { status: rewardClaim.status, reviewNote: rewardClaim.reviewNote },
    req,
  });

  // Thông báo + email cho sinh viên người gửi yêu cầu
  const student = await User.findById(rewardClaim.submittedBy).select('fullName email').lean();
  const project = await Project.findById(rewardClaim.projectId).select('code title name').lean();
  const projectLabel = project ? `${project.code || ''} ${project.title || project.name || ''}`.trim() : '';

  if (student) {
    const actionText =
      rewardClaim.status === 'APPROVED'
        ? 'đã được duyệt'
        : rewardClaim.status === 'REJECTED'
          ? 'bị từ chối'
          : 'đã được thanh toán';
    await notificationService.createForRecipients({
      eventName: 'reward-claim-reviewed',
      eventId: `${rewardClaim._id}:${Date.now()}`,
      recipients: [student._id],
      title: `Yêu cầu nhận thưởng ${actionText}`,
      message: `Yêu cầu nhận thưởng cho đề án "${projectLabel}" ${actionText}.${rewardClaim.reviewNote ? ` Ghi chú: ${rewardClaim.reviewNote}` : ''}`,
      type: rewardClaim.status === 'REJECTED' ? 'warning' : 'success',
      metadata: { claimId: rewardClaim._id, projectId: rewardClaim.projectId, status: rewardClaim.status },
    });

    await queueService.enqueueGenericEmail({
      to: student.email,
      subject: `Yêu cầu nhận thưởng ${actionText}`,
      text: `Yêu cầu nhận thưởng của bạn cho đề án "${projectLabel}" ${actionText}.`,
      html: `<p>Yêu cầu nhận thưởng của bạn cho đề án <strong>${projectLabel}</strong> ${actionText}.</p>`,
      userId: actor.id,
      recipients: [student.email],
    });
  }

  return rewardClaim;
}

module.exports = {
  getRewardClaim,
  saveRewardClaim,
  listAdminRewardClaims,
  reviewRewardClaim,
};
