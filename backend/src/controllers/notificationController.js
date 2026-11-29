const Notification = require('../models/Notification');
const ApiError = require('../utils/apiError');
const notificationService = require('../services/notificationService');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');

const BROADCAST_ROLES = ['ALL', 'STUDENT', 'MENTOR', 'JUDGE'];

const notificationController = {
  /**
   * GET /api/v1/notifications
   * Lấy danh sách thông báo của người dùng hiện tại (theo recipientId + role).
   * Query params: unreadOnly (boolean), limit (number)
   */
  getNotifications: async (req, res) => {
    const userId = req.user.id ?? req.user._id;
    const userRole = (req.user.role || req.user.systemRole || 'judge').toLowerCase();

    const { unreadOnly, status, page, limit } = req.query;

    const userObjId = new (require('mongoose')).Types.ObjectId(userId);
    const baseFilter = {
      $or: [{ recipientId: userObjId }, { userId: userObjId }],
    };
    // Admin được đọc toàn bộ thông báo được chỉ định cho mình (kèm recipientRole: 'admin').
    if (userRole !== 'admin') {
      baseFilter.recipientRole = userRole;
    }

    // Điều kiện "chưa đọc" tương thích cả 2 trường cũ-mới:
    // một bản ghi là chưa đọc khi isRead !== true VÀ read !== true (bao gồm cả trường hợp thiếu field ở dữ liệu legacy).
    const unreadCondition = { isRead: { $ne: true }, read: { $ne: true } };
    const isUnread = unreadOnly === 'true' || status === 'unread';
    const filter = isUnread ? { ...baseFilter, ...unreadCondition } : baseFilter;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [notifications, totalItems] = await Promise.all([
      Notification.find(filter)
        .select('title content message type isRead link actionUrl metadata createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Notification.countDocuments(filter),
    ]);

    // unreadCount khớp tuyệt đối với số bản ghi chưa đọc thực tế (dùng cùng điều kiện lọc).
    const unreadCount = await Notification.countDocuments({ ...baseFilter, ...unreadCondition });

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách thông báo thành công.',
      data: {
        notifications,
        total: totalItems,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalItems / limitNum),
        unreadCount,
      },
    });
  },

  /**
   * PATCH /api/v1/notifications/:id/read
   * Đánh dấu một thông báo là đã đọc.
   */
  markAsRead: async (req, res) => {
    const userId = req.user.id ?? req.user._id;
    const notificationId = req.params.id;

    const userObjId = new (require('mongoose')).Types.ObjectId(userId);
    const notification = await Notification.findOne({
      _id: notificationId,
      $or: [{ recipientId: userObjId }, { userId: userObjId }],
    });

    if (!notification) {
      throw ApiError.notFound('Không tìm thấy thông báo', 'NOTIFICATION_NOT_FOUND');
    }

    notification.isRead = true;
    notification.read = true;
    await notification.save();

    return res.status(200).json({
      success: true,
      message: 'Đã đánh dấu thông báo là đã đọc.',
      data: notification,
    });
  },

  /**
   * PATCH /api/v1/notifications/read-all
   * Đánh dấu tất cả thông báo của người dùng là đã đọc.
   */
  markAllAsRead: async (req, res) => {
    const userId = req.user.id ?? req.user._id;
    const userRole = (req.user.role || req.user.systemRole || 'judge').toLowerCase();

    const userObjId = new (require('mongoose')).Types.ObjectId(userId);
    await Notification.updateMany(
      {
        $or: [{ recipientId: userObjId }, { userId: userObjId }],
        recipientRole: userRole,
        isRead: { $ne: true },
        read: { $ne: true },
      },
      { isRead: true, read: true },
    );

    return res.status(200).json({
      success: true,
      message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
    });
  },

  /**
   * POST /api/v1/notifications
   * Tạo thông báo mới (dành cho admin/system).
   * Body: { recipientId, recipientRole, title, content, type, link, relatedEvaluationId, relatedProjectId }
   */
  createNotification: async (req, res) => {
    const {
      recipientId,
      recipientRole,
      title,
      content,
      type = 'info',
      link,
      relatedEvaluationId,
      relatedProjectId,
    } = req.body;

    if (!recipientId || !recipientRole || !title || !content) {
      throw ApiError.badRequest(
        'Thiếu thông tin bắt buộc: recipientId, recipientRole, title, content',
        'MISSING_FIELD',
      );
    }

    const notification = await Notification.create({
      recipientId,
      recipientRole,
      title,
      content,
      type,
      link: link || '',
      relatedEvaluationId: relatedEvaluationId || null,
      relatedProjectId: relatedProjectId || null,
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo thông báo thành công.',
      data: notification,
    });
  },

  /**
   * POST /api/v1/notifications/broadcast (Admin)
   * Phát thông báo thật tới toàn bộ nhóm đối tượng theo vai trò.
   * Body: { recipientRole: 'ALL'|'STUDENT'|'MENTOR'|'JUDGE', title, message, type?, link? }
   */
  broadcastNotification: async (req, res) => {
    const { recipientRole = 'ALL', title, content, message, type = 'info', link } = req.body;
    const cleanTitle = String(title || '').trim();
    const cleanMessage = String(content || message || '').trim();
    const normalizedRole = String(recipientRole || 'ALL').toUpperCase();

    if (!BROADCAST_ROLES.includes(normalizedRole)) {
      throw ApiError.badRequest('Nhóm đối tượng không hợp lệ.', 'INVALID_RECIPIENT_ROLE');
    }
    if (!cleanTitle || !cleanMessage) {
      throw ApiError.badRequest('Thiếu tiêu đề hoặc nội dung thông báo.', 'MISSING_FIELD');
    }

    const result = await notificationService.broadcastToRole({
      recipientRole: normalizedRole,
      title: cleanTitle,
      message: cleanMessage,
      type,
      actionUrl: link || '',
    });

    await logAuditAction({
      actor: req.user,
      action: AUDIT_ACTIONS.NOTIFICATION_BROADCAST,
      targetEntity: AUDIT_ENTITIES.NOTIFICATIONS,
      targetId: null,
      newValues: { recipientRole: normalizedRole, title: cleanTitle, recipientCount: result.recipientCount },
      req,
    });

    return res.status(201).json({
      success: true,
      message: `Đã phát thông báo tới ${result.recipientCount} người dùng nhóm ${normalizedRole}.`,
      data: result,
    });
  },
};

module.exports = notificationController;
