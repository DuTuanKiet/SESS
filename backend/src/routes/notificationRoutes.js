const express = require('express');
const { subscribeNotifications } = require('../services/publicNewsEvents');
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  notificationIdParamsSchema,
  notificationQuerySchema,
} = require('../validations/notificationValidation');

const router = express.Router();

router.get('/events', authenticate, subscribeNotifications);

/** GET /api/v1/notifications */
router.get(
  '/',
  authenticate,
  validate({ query: notificationQuerySchema }),
  notificationController.getNotifications,
);

/** PATCH /api/v1/notifications/read-all */
router.patch('/read-all', authenticate, notificationController.markAllAsRead);

/** PATCH /api/v1/notifications/:id/read */
router.patch(
  '/:id/read',
  authenticate,
  validate({ params: notificationIdParamsSchema }),
  notificationController.markAsRead,
);

/** POST /api/v1/notifications (Admin/system) */
router.post('/', authenticate, authorizeRoles(USER_ROLES.ADMIN), notificationController.createNotification);

/** POST /api/v1/notifications/broadcast (Admin) - phát thông báo theo nhóm vai trò */
router.post('/broadcast', authenticate, authorizeRoles(USER_ROLES.ADMIN), notificationController.broadcastNotification);
router.get('/broadcast', authenticate, authorizeRoles(USER_ROLES.ADMIN), notificationController.listBroadcasts);
router.patch('/broadcast/:id/pin', authenticate, authorizeRoles(USER_ROLES.ADMIN), notificationController.setBroadcastPin);

module.exports = router;
