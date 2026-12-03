const express = require('express');
const multer = require('multer');
const userController = require('../controllers/userController');
const adminDashboardController = require('../controllers/adminDashboardController');
const projectController = require('../controllers/projectController');
const mentorController = require('../controllers/mentorController');
const rewardClaimController = require('../controllers/rewardClaimController');
const competitionController = require('../controllers/competitionController');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const { requireRecaptcha } = require('../middlewares/recaptchaMiddleware');
const { createPublicEndpointLimiter } = require('../middlewares/redisRateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  createUserBodySchema,
  updateUserRoleBodySchema,
  updateUserStatusBodySchema,
  resetUserPasswordBodySchema,
  updateUserBodySchema,
} = require('../validations/userValidation');
const {
  adminListQuerySchema,
  listUsersQuerySchema,
  listProjectsQuerySchema,
  listAuditLogsQuerySchema,
  listMemberChangeRequestsQuerySchema,
  listEmailLogsQuerySchema,
  listMentorsQuerySchema,
  listContactMessagesQuerySchema,
  exportAuditLogsQuerySchema,
  objectIdParamsSchema,
} = require('../validations/adminQueryValidation');
const {
  listCompetitionsQuerySchema,
  competitionIdParamsSchema,
  competitionRoundParamsSchema,
  competitionAwardParamsSchema,
  competitionRoundBodySchema,
  competitionRoundUpdateBodySchema,
  competitionAwardBodySchema,
  createCompetitionBodySchema,
  updateCompetitionBodySchema,
  updateCompetitionStatusBodySchema,
} = require('../validations/competitionValidation');
const votingController = require('../controllers/votingController');
const adminContactController = require('../controllers/adminContactController');
const adminExcelImportController = require('../controllers/adminExcelImportController');
const adminExtraExportController = require('../controllers/adminExtraExportController');
const newsController = require('../controllers/newsController');
const judgingCouncilController = require('../controllers/judgingCouncilController');
  const {
    listVotingCampaignsQuerySchema,
    createVotingCampaignBodySchema,
    updateVotingCampaignBodySchema,
    updateVotingCampaignStatusBodySchema,
    objectIdParamsSchema: votingCampaignIdParamsSchema,
    campaignVotersQuerySchema,
  } = require('../validations/votingValidation');

const sponsorRoutes = require('./sponsorRoutes');
const healthController = require('../controllers/healthController');
const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/csv',
      'text/csv',
    ];
    const allowedExts = ['.xls', '.xlsx', '.csv'];
    const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    const mimeOk = allowedMimes.includes(file.mimetype);
    const extOk = allowedExts.includes(ext);
    if (mimeOk || extOk) cb(null, true);
    else cb(new Error('Chỉ chấp nhận file Excel (.xls, .xlsx) hoặc CSV (.csv), tối đa 5MB.'));
  },
});

const userImportLimiter = createPublicEndpointLimiter({
  max: 5,
  windowSeconds: 300,
  scope: 'user-import',
  message: 'Bạn đã import tài khoản quá nhiều lần. Vui lòng thử lại sau.',
  code: 'USER_IMPORT_RATE_LIMIT_EXCEEDED',
});

// Toàn bộ API /admin yêu cầu đăng nhập + role admin
router.use(authenticate, checkRole(USER_ROLES.ADMIN));
router.get('/users', validate({ query: listUsersQuerySchema }), adminDashboardController.handleListUsers);
router.post('/users', validate({ body: createUserBodySchema }), userController.createUser);
router.post(
  '/users/import',
  userImportLimiter,
  upload.single('file'),
  requireRecaptcha({ expectedAction: 'user_import' }),
  userController.importUsersExcel,
);
// Import tài khoản: template + preview (JSON, không cần file/recaptcha) - đặt TRƯỚC /users/:id
router.get('/users/import-template', userController.downloadUsersImportTemplate);
router.post('/users/import/preview', upload.single('file'), userController.previewUsersImport);
router.get('/users/export', adminDashboardController.handleExportUsersExcel);
router.get('/users/:id', validate({ params: objectIdParamsSchema }), userController.getUserDetail);
router.patch(
  '/users/:id/role',
  validate({ params: objectIdParamsSchema, body: updateUserRoleBodySchema }),
  userController.updateUserRole,
);
router.patch(
  '/users/:id/status',
  validate({ params: objectIdParamsSchema, body: updateUserStatusBodySchema }),
  userController.updateUserStatus,
);
router.post(
  '/users/:id/reset-password',
  validate({ params: objectIdParamsSchema, body: resetUserPasswordBodySchema }),
  userController.resetUserPassword,
);
router.patch(
  '/users/:id',
  validate({ params: objectIdParamsSchema, body: updateUserBodySchema }),
  userController.updateUser,
);

// ---------------------------------------------------------------------------
// Yêu cầu hủy phân công mentor (Admin duyệt)
// ---------------------------------------------------------------------------
router.get(
  '/assignment-cancellation-requests',
  mentorController.handleListAssignmentCancellationRequests,
);
router.patch(
  '/assignment-cancellation-requests/:id/review',
  validate({ params: objectIdParamsSchema, body: mentorController.reviewCancellationBodySchema }),
  mentorController.handleReviewAssignmentCancellation,
);

// ---------------------------------------------------------------------------
// Quản lý hồ sơ / trạng thái Mentor (Admin)
// ---------------------------------------------------------------------------
router.get('/mentors', validate({ query: listMentorsQuerySchema }), mentorController.handleGetAdminMentors);
router.post('/mentors', validate({ body: mentorController.createMentorBodySchema }), mentorController.handleCreateMentor);
router.patch(
  '/mentors/:id',
  validate({ params: objectIdParamsSchema, body: mentorController.updateMentorBodySchema }),
  mentorController.handleUpdateMentor,
);
router.patch(
  '/mentors/:id/status',
  validate({ params: objectIdParamsSchema, body: mentorController.updateMentorStatusBodySchema }),
  mentorController.handleUpdateMentorStatus,
);

// ---------------------------------------------------------------------------
// Quản lý tin tức (Admin) — danh sách toàn bộ tin tức (bao gồm nháp)
// ---------------------------------------------------------------------------
router.get('/news', validate({ query: adminListQuerySchema }), newsController.handleListAdminNews);

// ---------------------------------------------------------------------------
// Vinh danh mentor (Admin)
// ---------------------------------------------------------------------------
router.get('/honor-histories', mentorController.handleListHonorHistories);
router.post('/honor-histories', validate({ body: mentorController.createHonorHistoryBodySchema }), mentorController.handleCreateHonorHistory);

// ---------------------------------------------------------------------------
// Duyệt yêu cầu nhận thưởng (Admin)
// ---------------------------------------------------------------------------
router.get('/reward-claims', rewardClaimController.getAdminRewardClaims);
router.patch(
  '/reward-claims/:id/review',
  validate({ params: objectIdParamsSchema, body: rewardClaimController.reviewRewardClaimBodySchema }),
  rewardClaimController.reviewRewardClaim,
);

// ---------------------------------------------------------------------------
// Quản lý dự án / yêu cầu thành viên (toàn hệ thống)
// ---------------------------------------------------------------------------
router.get('/projects', validate({ query: listProjectsQuerySchema }), adminDashboardController.handleListProjects);
router.patch('/projects/:id/award', adminDashboardController.handleSetProjectAward);
router.patch('/projects/:id/round', projectController.handleUpdateProjectRound);
router.get('/member-change-requests', validate({ query: listMemberChangeRequestsQuerySchema }), adminDashboardController.handleListMemberChangeRequests);

// ---------------------------------------------------------------------------
// Dashboard & Audit (Admin)
// ---------------------------------------------------------------------------
router.get('/dashboard/summary', adminDashboardController.handleDashboardSummary);
router.get('/audit-logs', validate({ query: listAuditLogsQuerySchema }), adminDashboardController.handleAuditLogs);
router.get('/audit-logs/export', validate({ query: exportAuditLogsQuerySchema }), adminDashboardController.handleExportAuditLogs);

// ---------------------------------------------------------------------------
// Giám sát Email (Admin)
// ---------------------------------------------------------------------------
router.get('/email-logs', validate({ query: listEmailLogsQuerySchema }), adminDashboardController.handleListEmailLogs);

// ---------------------------------------------------------------------------
// Quản lý cuộc thi (Admin)
// ---------------------------------------------------------------------------
router.get('/competitions', validate({ query: listCompetitionsQuerySchema }), competitionController.handleListAdminCompetitions);
router.get('/competitions/export-excel', competitionController.handleExportCompetitionsExcel);
router.get('/competitions/:id', validate({ params: competitionIdParamsSchema }), competitionController.handleGetAdminCompetitionById);
router.post('/competitions', validate({ body: createCompetitionBodySchema }), competitionController.handleCreateCompetition);
  router.put('/competitions/:id', validate({ params: competitionIdParamsSchema, body: updateCompetitionBodySchema }), competitionController.handleUpdateCompetition);
  router.patch('/competitions/:id/status', validate({ params: competitionIdParamsSchema, body: updateCompetitionStatusBodySchema }), competitionController.handleUpdateCompetitionStatus);
  router.post('/competitions/upload-banner', competitionController.bannerUpload.single('banner'), competitionController.handleUploadBanner);

// ---------------------------------------------------------------------------
// Vong thi & giai thuong cap cuoc thi (Admin)
// ---------------------------------------------------------------------------
router.get('/competitions/:id/rounds', validate({ params: competitionIdParamsSchema }), competitionController.handleListCompetitionRounds);
router.post('/competitions/:id/rounds', validate({ params: competitionIdParamsSchema, body: competitionRoundBodySchema }), competitionController.handleCreateCompetitionRound);
router.put('/competitions/:id/rounds/:roundId', validate({ params: competitionRoundParamsSchema, body: competitionRoundUpdateBodySchema }), competitionController.handleUpdateCompetitionRound);
router.delete('/competitions/:id/rounds/:roundId', validate({ params: competitionRoundParamsSchema }), competitionController.handleDeleteCompetitionRound);
router.get('/competitions/:id/awards', validate({ params: competitionIdParamsSchema }), competitionController.handleListCompetitionAwards);
router.post('/competitions/:id/awards', validate({ params: competitionIdParamsSchema, body: competitionAwardBodySchema }), competitionController.handleCreateCompetitionAward);
router.put('/competitions/:id/awards/:awardId', validate({ params: competitionAwardParamsSchema, body: competitionAwardBodySchema }), competitionController.handleUpdateCompetitionAward);
router.delete('/competitions/:id/awards/:awardId', validate({ params: competitionAwardParamsSchema }), competitionController.handleDeleteCompetitionAward);

// ---------------------------------------------------------------------------
// Quản lý chiến dịch bình chọn (Admin)
// ---------------------------------------------------------------------------
router.get('/voting-campaigns', validate({ query: listVotingCampaignsQuerySchema }), votingController.handleListAdminVotingCampaigns);
router.post('/voting-campaigns', validate({ body: createVotingCampaignBodySchema }), votingController.handleCreateVotingCampaign);
router.put('/voting-campaigns/:id', validate({ params: votingCampaignIdParamsSchema, body: updateVotingCampaignBodySchema }), votingController.handleUpdateVotingCampaign);
router.patch('/voting-campaigns/:id/status', validate({ params: votingCampaignIdParamsSchema, body: updateVotingCampaignStatusBodySchema }), votingController.handleUpdateVotingCampaignStatus);
router.patch('/voting-campaigns/:id/projects/:projectId/lock', votingController.handleToggleProjectVoteLock);
router.get(
  '/voting-campaigns/:id/voters',
  validate({ params: votingCampaignIdParamsSchema, query: campaignVotersQuerySchema }),
  votingController.handleListCampaignVoters,
);




// ---------------------------------------------------------------------------
// Xuất Excel chuẩn CTUT cho các danh mục quản trị
// ---------------------------------------------------------------------------
router.get('/projects/export-excel', adminDashboardController.handleExportProjectsExcel);
router.get('/audit-logs/export-excel', adminDashboardController.handleExportAuditLogsExcel);
router.get('/mentors/export-excel', adminDashboardController.handleExportMentorsExcel);
router.get('/catalog/export-excel', adminExtraExportController.handleExportCatalogExcel);
router.get('/votes/export-excel', adminExtraExportController.handleExportVotingExcel);
router.get('/contact-messages/export-excel', adminExtraExportController.handleExportContactsExcel);
router.get('/appeals/export-excel', adminExtraExportController.handleExportAppealsExcel);
router.get('/results/export-excel', adminExtraExportController.handleExportResultsExcel);
router.get('/judge-assignments/export-excel', adminExtraExportController.handleExportJudgeAssignmentsExcel);
router.get('/news/export-excel', adminExtraExportController.handleExportNewsExcel);

// ---------------------------------------------------------------------------
// Nhập nhanh từ Excel (template + preview + commit) — catalog / rubrics / assignments
// ---------------------------------------------------------------------------
router.get('/catalog/import-template', adminExcelImportController.catalogImportTemplate);
router.post('/catalog/import/preview', upload.single('file'), adminExcelImportController.catalogImportPreview);
router.post('/catalog/import/commit', adminExcelImportController.catalogImportCommit);

router.get('/rubrics/import-template', adminExcelImportController.rubricImportTemplate);
router.post('/rubrics/import/preview', upload.single('file'), adminExcelImportController.rubricImportPreview);
router.post('/rubrics/import/commit', adminExcelImportController.rubricImportCommit);

router.get('/assignments/import-template', adminExcelImportController.assignmentImportTemplate);
router.post('/assignments/import/preview', upload.single('file'), adminExcelImportController.assignmentImportPreview);
router.post('/assignments/import/commit', adminExcelImportController.assignmentImportCommit);

// ---------------------------------------------------------------------------
// Contact inbox (Admin)
router.get('/contact-messages', validate({ query: listContactMessagesQuerySchema }), adminContactController.listContactMessages);
router.patch('/contact-messages/:id', validate({ params: objectIdParamsSchema }), adminContactController.updateContactMessage);
router.delete('/contact-messages/:id', validate({ params: objectIdParamsSchema }), adminContactController.deleteContactMessage);

// ---------------------------------------------------------------------------
// Milestones overview (Admin)
router.get('/milestones', validate({ query: listAuditLogsQuerySchema }), adminDashboardController.handleListMilestones);

// ---------------------------------------------------------------------------
// Hội đồng giám khảo (Admin)
// ---------------------------------------------------------------------------
router.get('/judging-councils', judgingCouncilController.listCouncils);
router.post('/judging-councils', judgingCouncilController.createCouncil);
router.put('/judging-councils/:id', validate({ params: objectIdParamsSchema }), judgingCouncilController.updateCouncil);
router.delete('/judging-councils/:id', validate({ params: objectIdParamsSchema }), judgingCouncilController.deleteCouncil);

// ---------------------------------------------------------------------------
// Votes overview (Admin)
router.get('/votes', validate({ query: listAuditLogsQuerySchema }), adminDashboardController.handleListVotes);

router.use('/sponsors', sponsorRoutes);

router.get('/health', healthController.health);

module.exports = router;
