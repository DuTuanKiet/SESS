const express = require('express');
const { SYSTEM_ROLES } = require('../utils/constants');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  getMentorsQuerySchema,
  getMentorByIdParamsSchema,
  getAssignmentsByProjectParamsSchema,
  paginationQuerySchema,
  assignMentorBodySchema,
  reassignMentorBodySchema,
} = require('../validations/mentorValidation');
const {
  handleGetMentors,
  handleGetMentorById,
  handleAssignMentor,
  handleReassignMentor,
  handleGetProjectAssignmentHistory,
  handleGetAuditHistory,
  handleListMentorAssignments,
  handleGetMyMentorProfile,
  handleGetMyAssignedProjects,
  handleGetMyNotifications,
  handleSendEmail,
  handleRequestCancelAssignment,
  handleGetHonorHistory,
  handleUpdateMyMentorProfile,
} = require('../controllers/mentorController');

// Self-service mentor routes
router.get('/mentors/me/profile', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleGetMyMentorProfile);
router.put('/mentors/me/profile', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleUpdateMyMentorProfile);
router.get('/mentors/me/assigned-projects', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleGetMyAssignedProjects);
router.get('/mentors/me/notifications', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleGetMyNotifications);
router.post('/mentors/me/send-email', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleSendEmail);
router.post('/mentors/me/request-cancel-assignment', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleRequestCancelAssignment);
router.get('/mentors/me/honor-history', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), handleGetHonorHistory);

/**
 * GET /api/v1/mentors
 * Láº¥y danh sÃ¡ch mentor. YÃªu cáº§u Ä‘Äƒng nháº­p.
 */
router.get(
  '/mentors',
  authMiddleware,
  validate({ query: getMentorsQuerySchema }),
  handleGetMentors
);

/**
 * GET /api/v1/mentors/:mentorId
 * Láº¥y chi tiáº¿t há»“ sÆ¡ mentor. YÃªu cáº§u Ä‘Äƒng nháº­p.
 */
router.get(
  '/mentors/:mentorId',
  authMiddleware,
  validate({ params: getMentorByIdParamsSchema }),
  handleGetMentorById
);



 /**
  * GET /api/v1/mentor-assignments
  * Danh sách phân công mentor (Admin)
  */
 router.get(
   '/mentor-assignments',
   authMiddleware,
   authorizeRoles(SYSTEM_ROLES.ADMIN),
   handleListMentorAssignments
 );
/**
 * GET /api/v1/mentor-assignments/audit-history
 * Láº¥y lá»‹ch sá»­ Audit Log phÃ¢n cÃ´ng mentor. Chá»‰ Admin.
 */
router.get(
  '/mentor-assignments/audit-history',
  authMiddleware,
  authorizeRoles(SYSTEM_ROLES.ADMIN),
  validate({ query: paginationQuerySchema }),
  handleGetAuditHistory
);

/**
 * GET /api/v1/mentor-assignments/project/:projectId
 * Láº¥y lá»‹ch sá»­ phÃ¢n cÃ´ng mentor cá»§a má»™t dá»± Ã¡n. YÃªu cáº§u Ä‘Äƒng nháº­p.
 */
router.get(
  '/mentor-assignments/project/:projectId',
  authMiddleware,
  validate({ params: getAssignmentsByProjectParamsSchema }),
  handleGetProjectAssignmentHistory
);

/**
 * POST /api/v1/mentor-assignments
 * PhÃ¢n cÃ´ng mentor cho dá»± Ã¡n. Chá»‰ Admin.
 */
router.post(
  '/mentor-assignments',
  authMiddleware,
  authorizeRoles(SYSTEM_ROLES.ADMIN),
  validate({ body: assignMentorBodySchema }),
  handleAssignMentor
);

/**
 * POST /api/v1/mentor-assignments/reassign
 * PhÃ¢n cÃ´ng láº¡i mentor cho dá»± Ã¡n. Chá»‰ Admin.
 */
router.post(
  '/mentor-assignments/reassign',
  authMiddleware,
  authorizeRoles(SYSTEM_ROLES.ADMIN),
  validate({ body: reassignMentorBodySchema }),
  handleReassignMentor
);

module.exports = router;

