const express = require('express');
const votingController = require('../controllers/votingController');
const { authenticate } = require('../middlewares/authMiddleware');
const { requireRecaptcha } = require('../middlewares/recaptchaMiddleware');
const { createPublicEndpointLimiter } = require('../middlewares/redisRateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  voteProjectParamsSchema,
  castVoteBodySchema,
  publicCampaignListQuerySchema,
  publicLeaderboardQuerySchema,
} = require('../validations/votingValidation');

const router = express.Router();
const authenticateVoter = (req, res, next) => req.get('authorization') ? authenticate(req, res, next) : next();

const votingLimiter = createPublicEndpointLimiter({
  max: 10,
  windowSeconds: 60,
  scope: 'public-vote',
  message:
    'Bạn đã gửi quá nhiều lượt bình chọn trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
  code: 'VOTE_RATE_LIMIT_EXCEEDED',
});

/** POST /api/v1/public/votes */
router.post(
  '/',
  votingLimiter,
  authenticateVoter,
  requireRecaptcha({ expectedAction: 'voting' }),
  validate({ body: castVoteBodySchema }),
  votingController.handleCastVote,
);

/** GET /api/v1/public/votes, /campaigns - Danh sách chiến dịch công khai */
router.get(
  '/',
  validate({ query: publicCampaignListQuerySchema }),
  votingController.handleListPublicCampaigns,
);
router.get(
  '/campaigns',
  validate({ query: publicCampaignListQuerySchema }),
  votingController.handleListPublicCampaigns,
);

/** GET /api/v1/public/votes/campaigns/:campaignId - Chi tiết chiến dịch */
router.get('/campaigns/:campaignId', votingController.handleGetPublicCampaignDetail);

/** GET /api/v1/public/votes/voted-status - Trạng thái đã bình chọn (theo campaignId) */
router.get('/voted-status', authenticateVoter, votingController.handleGetVotedStatus);

/** GET /api/v1/public/votes/leaderboard - Bảng xếp hạng dự án */
router.get(
  '/leaderboard',
  validate({ query: publicLeaderboardQuerySchema }),
  votingController.handleGetLeaderboard,
);

/** GET /api/v1/public/votes/:projectId/voted-status - Trạng thái đã bình chọn 1 dự án */
router.get('/:projectId/voted-status', authenticateVoter, votingController.handleGetVotedStatus);

/** GET /api/v1/public/votes/:projectId/summary - Tổng hợp kết quả bình chọn */
router.get(
  '/:projectId/summary',
  votingLimiter,
  validate({ params: voteProjectParamsSchema }),
  votingController.handleGetVoteSummary,
);

module.exports = router;
