const votingService = require('../services/votingService');
const { assertRequired, assertObjectId } = require('../utils/validation');

/**
 * Controller cho Bình chọn công khai (Public Voting).
 * Tất cả endpoint ở đây là CÔNG KHAI (không bắt buộc đăng nhập),
 * được bảo vệ bởi reCAPTCHA v3 + Redis rate limit ở tầng route.
 */

/** POST /api/v1/public/votes - Gửi lượt bình chọn */
const handleCastVote = async (req, res, next) => {
  try {
    const { projectId, option, comment } = req.body;

    assertRequired(projectId, 'projectId');
    assertRequired(option, 'option');
    assertObjectId(projectId, 'projectId');

    const voterKey = votingService.resolveVoterKey(req);

    const result = await votingService.castVote({
      projectId,
      voterKey,
      option,
      comment,
      recaptchaScore: req.recaptcha?.score ?? 0,
      recaptchaAction: req.recaptcha?.action ?? '',
      ipHash: votingService.resolveIpHash(req),
      req,
    });

    return res.status(201).json({
      success: true,
      code: 'VOTE_CASTED',
      message: 'Cảm ơn bạn đã gửi lượt bình chọn.',
      data: {
        voteId: result.vote._id,
        projectId: result.project.id,
        option: result.vote.option,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/public/votes/:projectId/summary - Tổng hợp kết quả bình chọn */
const handleGetVoteSummary = async (req, res, next) => {
  try {
    assertObjectId(req.params.projectId, 'projectId');
    const result = await votingService.getVoteSummary({ projectId: req.params.projectId });
    return res.status(200).json({
      success: true,
      code: 'VOTE_SUMMARY_FETCHED',
      message: 'Lấy tổng hợp kết quả bình chọn thành công.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/public/votes, /campaigns - Danh sách chiến dịch công khai */
const handleListPublicCampaigns = async (req, res, next) => {
  try {
    const data = await votingService.listPublicCampaigns(req.query);
    return res.status(200).json({
      success: true,
      code: 'PUBLIC_CAMPAIGNS_FETCHED',
      message: 'Lấy danh sách cuộc bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/public/votes/campaigns/:campaignId - Chi tiết chiến dịch công khai */
const handleGetPublicCampaignDetail = async (req, res, next) => {
  try {
    const data = await votingService.getPublicCampaignDetail(req.params.campaignId, {
      category: req.query.category,
      keyword: req.query.keyword,
    });
    return res.status(200).json({
      success: true,
      code: 'PUBLIC_CAMPAIGN_DETAIL_FETCHED',
      message: 'Lấy chi tiết cuộc bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/public/votes/voted-status, /:projectId/voted-status - Trạng thái đã bình chọn */
const handleGetVotedStatus = async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    if (projectId) assertObjectId(projectId, 'projectId');
    const data = await votingService.getVotedStatus(req, {
      campaignId: req.query.campaignId,
      projectId,
    });
    return res.status(200).json({
      success: true,
      code: 'VOTED_STATUS_FETCHED',
      message: 'Lấy trạng thái bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/public/votes/leaderboard - Bảng xếp hạng dự án */
const handleGetLeaderboard = async (req, res, next) => {
  try {
    const data = await votingService.getPublicLeaderboard({
      campaignId: req.query.campaignId,
      competitionId: req.query.competitionId,
      limit: req.query.limit,
    });
    return res.status(200).json({
      success: true,
      code: 'PUBLIC_LEADERBOARD_FETCHED',
      message: 'Lấy bảng xếp hạng bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller cho Admin Voting Campaign Management.
 * Tất cả endpoint yêu cầu đăng nhập + role admin.
 */

/** GET /api/v1/admin/voting-campaigns */
const handleListAdminVotingCampaigns = async (req, res, next) => {
  try {
    const data = await votingService.listAdminVotingCampaigns(req.query);
    return res.status(200).json({
      success: true,
      code: 'VOTING_CAMPAIGNS_FETCHED',
      message: 'Lấy danh sách chiến dịch bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/v1/admin/voting-campaigns */
const handleCreateVotingCampaign = async (req, res, next) => {
  try {
    const data = await votingService.createVotingCampaign(req.body, req.user);
    return res.status(201).json({
      success: true,
      code: 'VOTING_CAMPAIGN_CREATED',
      message: 'Tạo chiến dịch bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** PUT /api/v1/admin/voting-campaigns/:id */
const handleUpdateVotingCampaign = async (req, res, next) => {
  try {
    assertObjectId(req.params.id, 'id');
    const data = await votingService.updateVotingCampaign(req.params.id, req.body, req.user);
    return res.status(200).json({
      success: true,
      code: 'VOTING_CAMPAIGN_UPDATED',
      message: 'Cập nhật chiến dịch bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** PATCH /api/v1/admin/voting-campaigns/:id/status */
const handleUpdateVotingCampaignStatus = async (req, res, next) => {
  try {
    assertObjectId(req.params.id, 'id');
    const data = await votingService.updateVotingCampaignStatus(req.params.id, req.body, req.user);
    return res.status(200).json({
      success: true,
      code: 'VOTING_CAMPAIGN_STATUS_UPDATED',
      message: 'Cập nhật trạng thái chiến dịch bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** PATCH /api/v1/admin/voting-campaigns/:id/projects/:projectId/lock */
const handleToggleProjectVoteLock = async (req, res, next) => {
  try {
    assertObjectId(req.params.id, 'id');
    assertObjectId(req.params.projectId, 'projectId');
    const data = await votingService.toggleProjectVoteLock({
      campaignId: req.params.id,
      projectId: req.params.projectId,
      locked: req.body?.locked,
      actor: req.user,
    });
    return res.status(200).json({
      success: true,
      code: 'PROJECT_VOTE_LOCK_TOGGLED',
      message: data.locked ? 'Đã tạm khóa bình chọn dự án.' : 'Đã mở lại bình chọn dự án.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/v1/admin/voting-campaigns/:id/voters - Danh sách người bình chọn (Admin đối soát) */
const handleListCampaignVoters = async (req, res, next) => {
  try {
    assertObjectId(req.params.id, 'id');
    const data = await votingService.getCampaignVoters(req.params.id, {
      page: req.query.page,
      limit: req.query.limit,
      keyword: req.query.keyword,
    });
    return res.status(200).json({
      success: true,
      code: 'CAMPAIGN_VOTERS_FETCHED',
      message: 'Lấy danh sách người bình chọn thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  handleCastVote,
  handleGetVoteSummary,
  handleListPublicCampaigns,
  handleGetPublicCampaignDetail,
  handleGetVotedStatus,
  handleGetLeaderboard,
  handleListAdminVotingCampaigns,
  handleCreateVotingCampaign,
  handleUpdateVotingCampaign,
  handleUpdateVotingCampaignStatus,
  handleToggleProjectVoteLock,
  handleListCampaignVoters,
};