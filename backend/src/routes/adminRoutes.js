const express = require('express');
const userController = require('../controllers/userController');
const adminDashboardController = require('../controllers/adminDashboardController');
const mentorController = require('../controllers/mentorController');
const rewardClaimController = require('../controllers/rewardClaimController');
const competitionController = require('../controllers/competitionController');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  createUserBodySchema,
  updateUserRoleBodySchema,
  updateUserStatusBodySchema,
  resetUserPasswordBodySchema,
} = require('../validations/userValidation');
const {
  listUsersQuerySchema,
  listProjectsQuerySchema,
  listAuditLogsQuerySchema,
  listMemberChangeRequestsQuerySchema,
  listEmailLogsQuerySchema,
  exportAuditLogsQuerySchema,
  objectIdParamsSchema,
} = require('../validations/adminQueryValidation');
const {
  listCompetitionsQuerySchema,
  competitionIdParamsSchema,
  createCompetitionBodySchema,
  updateCompetitionBodySchema,
  updateCompetitionStatusBodySchema,
} = require('../validations/competitionValidation');

const router = express.Router();

// Toàn bộ API /admin yêu cầu đăng nhập + role admin
router.use(authenticate, checkRole(USER_ROLES.ADMIN));

// ---------------------------------------------------------------------------
// Quản lý tài khoản
// ---------------------------------------------------------------------------
router.get('/users', validate({ query: listUsersQuerySchema }), adminDashboardController.handleListUsers);
router.post('/users', validate({ body: createUserBodySchema }), userController.createUser);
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
router.get('/mentors', mentorController.handleGetAdminMentors);
router.patch(
  '/mentors/:id/status',
  validate({ params: objectIdParamsSchema, body: mentorController.updateMentorStatusBodySchema }),
  mentorController.handleUpdateMentorStatus,
);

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
router.get('/competitions/:id', validate({ params: competitionIdParamsSchema }), competitionController.handleGetAdminCompetitionById);
router.post('/competitions', validate({ body: createCompetitionBodySchema }), competitionController.handleCreateCompetition);
router.put('/competitions/:id', validate({ params: competitionIdParamsSchema, body: updateCompetitionBodySchema }), competitionController.handleUpdateCompetition);
router.patch('/competitions/:id/status', validate({ params: competitionIdParamsSchema, body: updateCompetitionStatusBodySchema }), competitionController.handleUpdateCompetitionStatus);

module.exports = router;