const rewardClaimService = require('../services/rewardClaimService');
const { z } = require('zod');

const reviewRewardClaimBodySchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PAID']),
  reviewNote: z.string().trim().optional().default(''),
}).strict();

async function getRewardClaim(req, res) {
  const data = await rewardClaimService.getRewardClaim({
    projectId: req.params.id,
    userId: req.user.id,
  });

  res.status(200).json({
    success: true,
    message: 'Lấy thông tin kê khai nhận thưởng thành công.',
    data,
  });
}

async function saveRewardClaim(req, res) {
  const { rewardClaim } = await rewardClaimService.saveRewardClaim({
    projectId: req.params.id,
    userId: req.user.id,
    payload: req.body,
  });

  res.status(200).json({
    success: true,
    message: 'Lưu thông tin kê khai nhận thưởng thành công.',
    data: { rewardClaim },
  });
}

/** GET /admin/reward-claims - admin danh sách yêu cầu nhận thưởng */
async function getAdminRewardClaims(req, res) {
  const data = await rewardClaimService.listAdminRewardClaims(req.query);
  res.status(200).json({
    success: true,
    message: 'Lấy danh sách yêu cầu nhận thưởng thành công.',
    data,
  });
}

/** PATCH /admin/reward-claims/:id/review - admin duyệt yêu cầu nhận thưởng */
async function reviewRewardClaim(req, res) {
  const rewardClaim = await rewardClaimService.reviewRewardClaim({
    claimId: req.params.id,
    status: req.body.status,
    reviewNote: req.body.reviewNote,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: `Đã cập nhật trạng thái yêu cầu nhận thưởng thành ${rewardClaim.status}.`,
    data: { rewardClaim },
  });
}

module.exports = {
  getRewardClaim,
  saveRewardClaim,
  getAdminRewardClaims,
  reviewRewardClaim,
  reviewRewardClaimBodySchema,
};
