const express = require('express');
const router = express.Router({ mergeParams: true });
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const authorizeProjectAccess = require('../middlewares/projectAccessMiddleware');
const { SYSTEM_ROLES } = require('../utils/constants');
const { handleCreateFeedback, handleGetFeedbacks } = require('../controllers/feedbackController');

const requireProjectAccess = authorizeProjectAccess({ allowInvitation: false });
router.get('/', authMiddleware, requireProjectAccess, handleGetFeedbacks);
router.post('/', authMiddleware, authorizeRoles(SYSTEM_ROLES.MENTOR, SYSTEM_ROLES.TEACHER), requireProjectAccess, handleCreateFeedback);

module.exports = router;
