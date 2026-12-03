const Notification = require('../models/Notification');
const User = require('../models/User');
const { publishNotification } = require('../services/publicNewsEvents');
const ApiError = require('../utils/apiError');
const notificationService = require('../services/notificationService');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');

const BROADCAST_ROLES = ['ALL', 'STUDENT', 'MENTOR', 'JUDGE'];

const notificationController = {
  listBroadcasts: async (_req, res) => {
    const data = await Notification.aggregate([
      { $match: { broadcastId: { $type: 'objectId' } } },
      { $group: { _id: '$broadcastId', title: { $first: '$title' }, isPinned: { $first: '$isPinned' },
        createdAt: { $min: '$createdAt' }, recipientCount: { $sum: 1 } } },
      { $sort: { createdAt: -1, _id: -1 } },
      { $limit: 20 },
    ]);
    res.json({ success: true, data });
  },

  setBroadcastPin: async (req, res) => {
    const { id } = req.params;
    const { isPinned } = req.body;
    if (!/^[0-9a-f]{24}$/i.test(id) || typeof isPinned !== 'boolean') {
      throw ApiError.badRequest('Trạng thái ghim hoặc mã thông báo không hợp lệ.');
    }
    const result = await Notification.updateMany({ broadcastId: id }, { $set: { isPinned } });
    if (!result.matchedCount) throw ApiError.notFound('Không tìm thấy đợt phát thông báo.');
    if (result.modifiedCount) {
      const recipients = await Notification.find({ broadcastId: id }).select('recipientId recipientRole').lean();
      for (const notice of recipients) publishNotification(notice.recipientId, notice.recipientRole);
    }
    res.json({ success: true, data: { isPinned, recipientCount: result.matchedCount } });
  },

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
        .select('title content message type isRead isPinned link actionUrl metadata createdAt')
        .sort({ isPinned: -1, createdAt: -1, _id: -1 })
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
    publishNotification(userId, notification.recipientRole);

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
    const result = await Notification.updateMany(
      {
        $or: [{ recipientId: userObjId }, { userId: userObjId }],
        recipientRole: userRole,
        isRead: { $ne: true },
        read: { $ne: true },
      },
      { isRead: true, read: true },
    );

    if (result.modifiedCount) publishNotification(userId, userRole);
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

    const recipient = await User.findById(recipientId).select('role systemRole').lean();
    if (!recipient) throw ApiError.notFound('Không tìm thấy người nhận.');
    const resolvedRole = String(recipient.role || recipient.systemRole).toLowerCase();
    if (String(recipientRole).toLowerCase() !== resolvedRole) {
      throw ApiError.badRequest('Vai trò người nhận không khớp.', 'RECIPIENT_ROLE_MISMATCH');
    }
    const notification = await Notification.create({
      recipientId,
      recipientRole: resolvedRole,
      title,
      content,
      type,
      link: link || '',
      relatedEvaluationId: relatedEvaluationId || null,
      relatedProjectId: relatedProjectId || null,
    });

    publishNotification(recipientId, resolvedRole);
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
    const { recipientRole = 'ALL', title, content, message, type = 'info', link, isPinned } = req.body;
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
      isPinned: isPinned === true,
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
