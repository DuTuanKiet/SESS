const Notification = require('../models/Notification');
const { publishNotification } = require('./publicNewsEvents');
const ProjectMember = require('../models/ProjectMember');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const {
  MEMBER_CHANGE_REQUEST_TYPE,
  PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_STATUS,
  USER_ROLES,
  USER_STATUS,
} = require('../utils/constants');

const EVENT_NAMES = Object.freeze({
  INVITATION_CREATED: 'invitation-created',
  INVITATION_RESPONDED: 'invitation-responded',
  PROJECT_SUBMITTED: 'project-submitted',
  MILESTONE_COMMENT_ADDED: 'milestone-comment-added',
  MEMBER_CHANGE_APPROVED: 'member-change-approved',
  PROJECT_CANCELLATION_APPROVED: 'project-cancellation-approved',
  MILESTONE_CREATED: 'milestone-created',
});

const getId = (value) => {
  const id = value?._id ?? value?.id ?? value;
  return id ? String(id) : '';
};

const getEventOccurrenceId = (document) => {
  const id = getId(document);
  // ProjectMember có thể được dùng lại cho lời mời mới sau khi lời mời cũ bị từ chối.
  const timestamp = document?.updatedAt ?? document?.createdAt;
  return timestamp ? `${id}:${new Date(timestamp).getTime()}` : id;
};

const safeString = (value, fallback = '') => String(value ?? fallback).trim();
const describeProject = (project) => {
  const title = safeString(project?.title, 'Đề tài');
  const code = safeString(project?.code);
  return code ? `«${title}» (Mã: ${code})` : `«${title}»`;
};

/**
 * Chuẩn hóa `type` nghiệp vụ về enum cho phép của model Notification.
 * Model chỉ chấp nhận ['info','warning','success','error'].
 */
const normalizeNotificationType = (type) => {
  switch (type) {
    case 'warning':
    case 'cancellation':
      return 'warning';
    case 'success':
      return 'success';
    case 'error':
      return 'error';
    case 'invitation':
    case 'project':
    case 'feedback':
    case 'review':
    case 'info':
    default:
      return 'info';
  }
};

/**
 * Phân giải `recipientRole` cho danh sách recipient để bộ lọc đọc
 * (notificationController) theo { recipientId, recipientRole } hoạt động đúng.
 */
const resolveRecipientRoles = async (recipientIds) => {
  const users = await User.find({ _id: { $in: recipientIds } })
    .select('_id role systemRole')
    .lean();
  const roleById = new Map(
    users.map((u) => [String(u._id), String(u.systemRole || u.role || 'student').toLowerCase()]),
  );
  return roleById;
};

/** Lưu thông báo theo khóa sự kiện để retry không tạo bản ghi trùng. */
const createForRecipients = async ({
  eventName,
  eventId,
  recipients,
  title,
  message,
  type,
  actionUrl,
  metadata,
  isPinned = false,
  broadcastId,
}) => {
  const uniqueRecipients = [...new Set((recipients || []).map(getId).filter(Boolean))];
  if (!eventId || !uniqueRecipients.length) return;

  const roleById = await resolveRecipientRoles(uniqueRecipients);
  const normalizedType = normalizeNotificationType(type);

  await Promise.all(
    uniqueRecipients.map(async (recipientId) => {
      const eventKey = `${eventName}:${getId(eventId)}:${recipientId}`;
      try {
        const result = await Notification.updateOne(
          { eventKey },
          {
            $setOnInsert: {
              recipientId,
              userId: recipientId,
              recipientRole: roleById.get(recipientId) || null,
              title,
              content: message,
              type: normalizedType,
              link: actionUrl,
              metadata: metadata || {},
              isPinned,
              broadcastId,
              eventKey,
            },
          },
          { upsert: true, runValidators: true, setDefaultsOnInsert: true },
        );
        if (result.upsertedCount) publishNotification(recipientId, roleById.get(recipientId));
      } catch (error) {
        if (error?.code === 11000) return;
        console.error(`[Notification] Không tạo được ${eventName} cho ${recipientId}:`, error.message);
      }
    }),
  );
};

const safelyNotify = async (eventName, callback) => {
  try {
    await callback();
  } catch (error) {
    console.error(`[Notification] Không xử lý được sự kiện ${eventName}:`, error.message);
  }
};

/**
 * Phát thông báo hàng loạt cho 1 nhóm đối tượng theo vai trò.
 * recipientRole: 'ALL' | 'STUDENT' | 'MENTOR' | 'JUDGE'
 * Mỗi lần phát tạo eventId riêng nên các lần phát lại không bị khử trùng.
 */
const broadcastToRole = async ({ recipientRole = 'ALL', title, message, type = 'info', actionUrl = '', isPinned = false } = {}) => {
  const mentorRoles = [USER_ROLES.MENTOR, USER_ROLES.TEACHER];
  const roleMap = { STUDENT: [USER_ROLES.STUDENT], MENTOR: mentorRoles, JUDGE: [USER_ROLES.JUDGE] };
  const normalizedRole = String(recipientRole || 'ALL').toUpperCase();
  const filter = { status: USER_STATUS.ACTIVE };
  if (normalizedRole === 'ALL') {
    filter.role = { $in: [USER_ROLES.STUDENT, ...mentorRoles, USER_ROLES.JUDGE] };
  } else if (roleMap[normalizedRole]) {
    filter.role = { $in: roleMap[normalizedRole] };
  } else {
    return { recipientCount: 0 };
  }

  const users = await User.find(filter).select('_id').lean();
  const recipients = users.map((u) => u._id);
  if (!recipients.length) return { recipientCount: 0 };

  const broadcastId = new Notification.base.Types.ObjectId();
  const eventId = String(broadcastId);
  await createForRecipients({
    eventName: 'ADMIN_BROADCAST',
    isPinned,
    broadcastId,
    eventId,
    recipients,
    title,
    message,
    type,
    actionUrl,
  });
  return { recipientCount: recipients.length, broadcastId };
};

/** Gửi thông báo tới sinh viên được mời sau khi lời mời đã được lưu. */
const notifyInvitationCreated = async ({ project, invitation, invitee }) =>
  safelyNotify(EVENT_NAMES.INVITATION_CREATED, () =>
    createForRecipients({
      eventName: EVENT_NAMES.INVITATION_CREATED,
      eventId: getEventOccurrenceId(invitation),
      recipients: [invitee?._id],
      title: '[Lời mời tham gia] Mời tham gia nhóm dự án khởi nghiệp',
      message: `Ban Tổ chức trân trọng kính mời Ông/Bà tham gia nhóm thực hiện dự án ${describeProject(project)}. Đề nghị xem xét và phản hồi lời mời trên hệ thống trước thời hạn quy định.`,
      type: 'invitation',
      actionUrl: '/student/projects',
      metadata: {
        projectId: getId(project),
        invitationId: getId(invitation),
        projectCode: project?.code ?? '',
      },
    }),
  );

/** Báo cho người gửi lời mời biết sinh viên đã chấp nhận hoặc từ chối. */
const notifyInvitationResponded = async ({ project, invitation }) =>
  safelyNotify(EVENT_NAMES.INVITATION_RESPONDED, () => {
    const accepted = invitation?.status === PROJECT_MEMBER_STATUS.ACCEPTED;
    return createForRecipients({
      eventName: EVENT_NAMES.INVITATION_RESPONDED,
      eventId: getEventOccurrenceId(invitation),
      recipients: [invitation?.invitedBy],
      title: accepted ? '[Phê duyệt tham gia] Lời mời đã được chấp nhận' : '[Từ chối tham gia] Lời mời đã bị từ chối',
      message:
        `Lời mời tham gia dự án ${describeProject(project)} ` +
        `đã được ${accepted ? 'chấp nhận' : 'từ chối'}. Đề nghị ${accepted ? 'bố trí phân công công việc và theo dõi tiến độ thực hiện' : 'tiếp tục tìm kiếm thành viên phù hợp cho nhóm'}.`,
      type: 'invitation',
      actionUrl: `/student/projects/${getId(project)}`,
      metadata: { projectId: getId(project), invitationId: getId(invitation), response: invitation?.status },
    });
  });

/** Báo cho các Admin có vai trò hiện hành biết đề tài đã được nộp. */
const notifyProjectSubmitted = async ({ project, revision }) =>
  safelyNotify(EVENT_NAMES.PROJECT_SUBMITTED, async () => {
    const admins = await User.find({ role: USER_ROLES.ADMIN, status: USER_STATUS.ACTIVE })
      .select('_id')
      .lean();
    await createForRecipients({
      eventName: EVENT_NAMES.PROJECT_SUBMITTED,
      eventId: revision?._id,
      recipients: admins.map((admin) => admin._id),
      title: '[Chờ phê duyệt] Có hồ sơ dự án mới được nộp',
      message: `Hồ sơ dự án ${describeProject(project)} đã được nộp và đang chờ Ban Tổ chức phê duyệt. Đề nghị Quý cán bộ truy cập hệ thống để thẩm định và xử lý theo quy trình.`,
      type: 'project',
      actionUrl: '/admin',
      metadata: { projectId: getId(project), revisionId: getId(revision), projectCode: project?.code ?? '' },
    });
  });

/** Thông báo cho các thành viên đã chấp nhận khi Mentor thêm nhận xét milestone. */
const notifyMilestoneCommentAdded = async ({ project, milestone, comment }) =>
  safelyNotify(EVENT_NAMES.MILESTONE_COMMENT_ADDED, async () => {
    const memberIds = await ProjectMember.distinct('userId', {
      projectId: project?._id,
      status: PROJECT_MEMBER_STATUS.ACCEPTED,
      role: { $in: [PROJECT_MEMBER_ROLES.OWNER, PROJECT_MEMBER_ROLES.MEMBER] },
    });

    await createForRecipients({
      eventName: EVENT_NAMES.MILESTONE_COMMENT_ADDED,
      eventId: comment?._id,
      recipients: memberIds,
      title: '[Phản hồi cố vấn] Giảng viên cố vấn đã nhận xét tiến độ',
      message:
        `Giảng viên cố vấn đã thêm nhận xét cho mốc tiến độ «${safeString(milestone?.title, 'Milestone')}» ` +
        `của dự án ${describeProject(project)}. Đề nghị nhóm xem xét và triển khai điều chỉnh theo nhận xét.`,
      type: 'feedback',
      actionUrl: `/student/projects/${getId(project)}`,
      metadata: {
        projectId: getId(project),
        milestoneId: getId(milestone),
        commentId: getId(comment),
      },
    });
  });

/** Thông báo cho Trưởng nhóm và các thành viên đã chấp nhận khi Mentor tạo mốc tiến độ mới. */
const notifyMilestoneCreated = async ({ project, milestone, actor }) =>
  safelyNotify(EVENT_NAMES.MILESTONE_CREATED, async () => {
    const memberIds = await ProjectMember.distinct('userId', {
      projectId: project?._id,
      status: PROJECT_MEMBER_STATUS.ACCEPTED,
      role: { $in: [PROJECT_MEMBER_ROLES.OWNER, PROJECT_MEMBER_ROLES.MEMBER] },
    });

    const leaderId = project?.leaderInfo?.userId ?? project?.leaderId ?? project?.ownerId;
    const recipients = [...new Set([...memberIds, leaderId].filter(Boolean))];

    const dueDateText = milestone?.dueDate
      ? ` Hạn nộp: ${new Date(milestone.dueDate).toLocaleDateString('vi-VN')}`
      : '';

    await createForRecipients({
      eventName: EVENT_NAMES.MILESTONE_CREATED,
      eventId: milestone?._id,
      recipients,
      title: '[Tiến độ] Có mốc tiến độ mới',
      message:
        `Giảng viên cố vấn ${safeString(actor?.fullName, actor?.email || 'Cố vấn')} đã tạo mốc tiến độ «${safeString(milestone?.title, 'Milestone')}» ` +
        `của dự án ${describeProject(project)}.${dueDateText} Đề nghị nhóm theo dõi và chuẩn bị minh chứng nộp đúng hạn.`,
      type: 'info',
      actionUrl: `/student/projects/${getId(project)}`,
      metadata: {
        projectId: getId(project),
        milestoneId: getId(milestone),
        actorId: getId(actor),
        projectCode: project?.code ?? '',
      },
    });
  });

/** Báo cho người gửi yêu cầu và người bị tác động khi Admin duyệt thay đổi thành viên. */
const notifyMemberChangeApproved = async ({ project, changeRequest }) =>
  safelyNotify(EVENT_NAMES.MEMBER_CHANGE_APPROVED, () => {
    const action = changeRequest?.type === MEMBER_CHANGE_REQUEST_TYPE.ADD ? 'thêm' : 'xóa';
    const projectTitle = safeString(project?.title, 'Đề tài');
    return createForRecipients({
      eventName: EVENT_NAMES.MEMBER_CHANGE_APPROVED,
      eventId: changeRequest?._id,
      recipients: [changeRequest?.requesterId, changeRequest?.targetUserId],
      title: '[Phê duyệt thay đổi] Yêu cầu thay đổi thành viên đã được duyệt',
      message: `Yêu cầu ${action} thành viên trong dự án «${projectTitle}» đã được Ban Tổ chức phê duyệt. Đề nghị nhóm cập nhật danh sách thành viên và phân công công việc phù hợp.`,
      type: 'review',
      actionUrl: `/student/projects/${getId(project)}`,
      metadata: {
        projectId: getId(project),
        requestId: getId(changeRequest),
        requestType: changeRequest?.type,
      },
    });
  });

/** Báo cho người yêu cầu và thành viên hiện tại khi Admin duyệt hủy đề tài. */
const notifyProjectCancellationApproved = async ({ project, request }) =>
  safelyNotify(EVENT_NAMES.PROJECT_CANCELLATION_APPROVED, async () => {
    const memberIds = await ProjectMember.distinct('userId', {
      projectId: project?._id,
      status: PROJECT_MEMBER_STATUS.ACCEPTED,
    });

    await createForRecipients({
      eventName: EVENT_NAMES.PROJECT_CANCELLATION_APPROVED,
      eventId: request?._id,
      recipients: [request?.requestedBy, ...memberIds],
      title: '[Phê duyệt] Yêu cầu hủy dự án đã được duyệt',
      message: `Yêu cầu hủy dự án ${describeProject(project)} đã được Ban Tổ chức phê duyệt. Đề nghị nhóm hoàn tất việc bàn giao tài liệu và đóng các mốc tiến độ liên quan.`,
      type: 'cancellation',
      actionUrl: `/student/projects/${getId(project)}`,
      metadata: { projectId: getId(project), requestId: getId(request), projectCode: project?.code ?? '' },
    });
  });

/** Lấy trang thông báo của user và unread count trên toàn bộ thông báo của user đó. */
const getNotifications = async ({ userId, status = 'all', page = 1, limit = 20 }) => {
  const filter = { recipientId: userId };
  if (status === 'unread') filter.isRead = false;

  const skip = (page - 1) * limit;
  const [notifications, totalItems, unreadCount] = await Promise.all([
    Notification.find(filter)
      .select('title content type isRead link metadata createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
};

/** Đánh dấu đã đọc trong phạm vi user hiện tại; gọi lại trên cùng bản ghi vẫn thành công. */
const markNotificationRead = async ({ notificationId, userId }) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: userId },
    { $set: { isRead: true } },
    { new: true },
  )
    .select('_id isRead')
    .lean();

  if (!notification) throw ApiError.notFound('Không tìm thấy thông báo', 'NOTIFICATION_NOT_FOUND');

  const unreadCount = await Notification.countDocuments({ recipientId: userId, isRead: false });
  return { notification, unreadCount };
};

/** Đánh dấu đã đọc tất cả thông báo chỉ của user hiện tại. */
const markAllNotificationsRead = async ({ userId }) => {
  const result = await Notification.updateMany(
    { recipientId: userId, isRead: false },
    { $set: { isRead: true } },
  );

  return { modifiedCount: result.modifiedCount, unreadCount: 0 };
};

module.exports = {
  createForRecipients,
  broadcastToRole,
  notifyInvitationCreated,
  notifyInvitationResponded,
  notifyProjectSubmitted,
  notifyMilestoneCommentAdded,
  notifyMilestoneCreated,
  notifyMemberChangeApproved,
  notifyProjectCancellationApproved,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
