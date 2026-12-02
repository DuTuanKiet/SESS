const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Mentor = require('../models/Mentor');
const MentorAssignment = require('../models/MentorAssignment');
const Project = require('../models/Project');
const HonorHistory = require('../models/HonorHistory');
const AssignmentCancellationRequest = require('../models/AssignmentCancellationRequest');
const AuditLog = require('../models/AuditLog');
const { createAuditLog } = require('./auditService');
const projectService = require('./projectService');
const notificationService = require('./notificationService');
const queueService = require('./queueService');
const { createError } = require('../middlewares/errorHandler');
const {
  SYSTEM_ROLES,
  USER_ROLES,
  USER_STATUS,
  AUTH_PROVIDERS,
  PROJECT_STATUS,
  ASSIGNMENT_STATUS,
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  AUDIT_TARGETS,
  MAX_PROJECTS_PER_MENTOR,
  MENTOR_STATUS,
  MENTOR_DEFAULT_MAX_PROJECTS,
  MENTORSHIP_ELIGIBLE_STATUSES,
} = require('../utils/constants');
const { assertValidTransition } = require('../utils/projectStateMachine');
const { escapeRegex } = require('../utils/validation');
const { buildPagination } = require('../utils/pagination');
/**
 * Lấy danh sách mentor trực tiếp từ bảng Mentor với số lượng dự án đang phát triển (UnderMentorship).
 * Hỗ trợ phân trang, lọc theo lĩnh vực/chuyên môn, tìm kiếm tên/email và lọc theo tình trạng tải.
 * Một mentor tối đa chỉ nhận 2 dự án cố vấn đồng thời.
 */
async function getMentors({ page = 1, limit = 10, field, keyword, availability = 'all' } = {}) {
  const matchConditions = [];

  // Lọc theo lĩnh vực nhận hướng dẫn (fields) hoặc chuyên môn sâu (expertise) trực tiếp từ bảng Mentor
  if (field) {
    const safeField = escapeRegex(String(field).trim());
    matchConditions.push({
      $or: [
        { fields: { $regex: safeField, $options: 'i' } },
        { expertise: { $regex: safeField, $options: 'i' } },
      ],
    });
  }

  // Lọc theo họ tên hoặc email trực tiếp từ bảng Mentor
  if (keyword) {
    const safeKeyword = escapeRegex(String(keyword).trim());
    matchConditions.push({
      $or: [
        { fullName: { $regex: safeKeyword, $options: 'i' } },
        { email: { $regex: safeKeyword, $options: 'i' } },
      ],
    });
  }

  const matchStage = matchConditions.length > 0 ? { $and: matchConditions } : {};
  const skip = (page - 1) * limit;

  // Aggregation bắt đầu trực tiếp từ Model Mentor
  const pipeline = [
    { $match: matchStage },
    // Join với bảng User để lấy thông tin tài khoản (avatarUrl, role)
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user',
      },
    },
    {
      $unwind: {
        path: '$user',
        preserveNullAndEmptyArrays: true,
      },
    },
    // Join với MentorAssignments để đếm các dự án ĐANG PHÁT TRIỂN (UNDER_MENTORSHIP)
    {
      $lookup: {
        from: 'mentorassignments',
        let: { mentorUserId: '$userId' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$mentorId', '$$mentorUserId'] },
              status: ASSIGNMENT_STATUS.ASSIGNED,
            },
          },
          {
            $lookup: {
              from: 'projects',
              localField: 'projectId',
              foreignField: '_id',
              as: 'project',
            },
          },
          { $unwind: { path: '$project', preserveNullAndEmptyArrays: true } },
          // Chỉ tính các dự án đang trong giai đoạn cố vấn phát triển (UNDER_MENTORSHIP)
          {
            $match: {
              'project.status': PROJECT_STATUS.UNDER_MENTORSHIP,
            },
          },
          {
            $project: {
              _id: 0,
              projectId: '$project._id',
              code: '$project.code',
              title: { $ifNull: ['$project.title', '$project.name'] },
              projectName: '$project.name',
              projectField: '$project.field',
              status: '$project.status',
            },
          },
        ],
        as: 'activeAssignments',
      },
    },
    {
      $addFields: {
        activeProjectsCount: { $size: '$activeAssignments' },
        maxProjects: MAX_PROJECTS_PER_MENTOR, // Luôn cố định là 2 dự án đồng thời
        canAcceptMore: {
          $and: [
            { $eq: ['$status', MENTOR_STATUS.ACTIVE] },
            { $lt: [{ $size: '$activeAssignments' }, MAX_PROJECTS_PER_MENTOR] },
          ],
        },
        currentProjects: '$activeAssignments',
      },
    },
    // Whitelist Positive Projection: Nhận trường role từ bảng User, thông tin chuyên môn từ bảng Mentor
    {
      $project: {
        _id: '$userId',
        mentorProfileId: '$_id',
        userId: '$userId',
        email: 1,
        fullName: 1,
        avatarUrl: { $ifNull: ['$user.avatarUrl', ''] },
        role: { $ifNull: ['$user.role', USER_ROLES.MENTOR] },
        systemRole: { $ifNull: ['$user.systemRole', SYSTEM_ROLES.MENTOR] },
        status: 1,
        expertise: 1,
        fields: 1,
        bio: 1,
        profile: {
          fullName: '$fullName',
          bio: '$bio',
          field: { $ifNull: [{ $arrayElemAt: ['$fields', 0] }, ''] },
        },
        activeProjectsCount: 1,
        maxProjects: 1,
        canAcceptMore: 1,
        currentProjects: 1,
        createdAt: 1,
      },
    },
  ];

  // Lọc theo availability nếu có
  if (availability === 'available') {
    pipeline.push({ $match: { canAcceptMore: true } });
  } else if (availability === 'full') {
    pipeline.push({ $match: { canAcceptMore: false, status: MENTOR_STATUS.ACTIVE } });
  }

  const countPipeline = [...pipeline, { $count: 'total' }];
  const [countResult] = await Mentor.aggregate(countPipeline);
  const total = countResult?.total ?? 0;

  pipeline.push({ $skip: skip }, { $limit: limit });
  const mentors = await Mentor.aggregate(pipeline);

  return {
    mentors,
    pagination: buildPagination({ page, limit, total }),
  };
}

/**
 * Lấy chi tiết hồ sơ một mentor thông qua bảng Mentor.
 * Tái sử dụng findMentorByUserId và ensureMentorProfile đã có sẵn.
 */
async function getMentorById(mentorId) {
  // Tái sử dụng hàm findMentorByUserId đã có sẵn
  let mentor = await findMentorByUserId(mentorId).lean();
  if (!mentor) {
    // Dự phòng trường hợp caller truyền Mentor._id thay vì userId
    mentor = await Mentor.findById(mentorId).lean();
  }

  // Nếu chưa có trong bảng Mentor, kiểm tra bảng User theo đúng trường role (USER_ROLES.MENTOR)
  if (!mentor) {
    const user = await User.findOne({ _id: mentorId, role: USER_ROLES.MENTOR }).lean();
    if (!user) {
      throw createError('Không tìm thấy mentor.', 404, 'MENTOR_NOT_FOUND');
    }
    // Tái sử dụng ensureMentorProfile đã có sẵn
    const created = await ensureMentorProfile(user);
    mentor = created ? (created.toObject ? created.toObject() : created) : null;
  }

  if (!mentor) {
    throw createError('Không tìm thấy mentor.', 404, 'MENTOR_NOT_FOUND');
  }

  // Lấy avatarUrl và role từ User
  const user = await User.findById(mentor.userId).select('avatarUrl role').lean();

  const assignments = await MentorAssignment.find({ mentorId: mentor.userId })
    .populate('projectId', 'name field status')
    .sort({ assignedAt: -1 })
    .lean();

  // Dự án đang phát triển (UnderMentorship và Assigned)
  const activeProjects = assignments
    .filter(
      (a) =>
        a.status === ASSIGNMENT_STATUS.ASSIGNED &&
        a.projectId?.status === PROJECT_STATUS.UNDER_MENTORSHIP
    )
    .map((a) => ({
      ...a.projectId,
      assignmentStatus: a.status,
      assignedAt: a.assignedAt,
      startedAt: a.startedAt,
    }));

  // Dự án đã kết thúc hoặc không còn trong UnderMentorship
  const pastProjects = assignments
    .filter(
      (a) =>
        a.status !== ASSIGNMENT_STATUS.ASSIGNED ||
        a.projectId?.status !== PROJECT_STATUS.UNDER_MENTORSHIP
    )
    .map((a) => ({
      ...a.projectId,
      assignmentStatus: a.status,
      assignedAt: a.assignedAt,
      startedAt: a.startedAt,
      endedAt: a.endedAt,
    }));

  return {
    _id: mentor.userId,
    mentorProfileId: mentor._id,
    userId: mentor.userId,
    email: mentor.email,
    fullName: mentor.fullName,
    avatarUrl: user?.avatarUrl || '',
    role: user?.role || USER_ROLES.MENTOR,
    systemRole: user?.systemRole || SYSTEM_ROLES.MENTOR,
    status: mentor.status,
    expertise: mentor.expertise || [],
    fields: mentor.fields || [],
    bio: mentor.bio || '',
    profile: {
      fullName: mentor.fullName,
      bio: mentor.bio || '',
      field: mentor.fields?.[0] || '',
    },
    activeProjectsCount: activeProjects.length,
    maxProjects: MAX_PROJECTS_PER_MENTOR, // Cố định 2 dự án đồng thời
    canAcceptMore: mentor.status === MENTOR_STATUS.ACTIVE && activeProjects.length < MAX_PROJECTS_PER_MENTOR,
    activeProjects,
    pastProjects,
    createdAt: mentor.createdAt,
  };
}
/** Phân công mentor cho dự án.
 * Ràng buộc: 1 dự án chỉ có 1 mentor active, mentor không quá 2 dự án cùng lúc.*/
const isTransactionUnsupportedError = (error) => {
  const message = String(error?.message ?? '');
  return (
    error?.code === 20 ||
    /does not support retryable writes/i.test(message) ||
    /transaction numbers are only allowed/i.test(message) ||
    /transactions? (are|is) not supported/i.test(message)
  );
};

async function assignMentorToProject({ projectId, mentorId, adminId, note }) {
  const project = await projectService.getProjectById(projectId);
  // Ràng buộc nghiệp vụ: Dự án phải ở trạng thái đủ điều kiện phân công (trước UnderMentorship)
  if (!MENTORSHIP_ELIGIBLE_STATUSES.includes(project.status)) {
    throw createError(
      `Dự án đang ở trạng thái '${project.status}', không đủ điều kiện phân công mentor. Chỉ chấp nhận các trạng thái: ${MENTORSHIP_ELIGIBLE_STATUSES.join(', ')}.`,
      400,
      'PROJECT_NOT_ELIGIBLE_FOR_ASSIGNMENT'
    );
  }
  // Kiểm tra chuyển trạng thái hợp lệ theo State Machine TRƯỚC KHI tạo assignment
  assertValidTransition({
    currentStatus: project.status,
    targetStatus: PROJECT_STATUS.UNDER_MENTORSHIP,
    context: 'assignMentorToProject',
  });
  // Ràng buộc 1:1: kiểm tra dự án đã có mentor active chưa
  const existingAssignment = await MentorAssignment.findOne({
    projectId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  }).lean();
  if (existingAssignment) {
    throw createError(
      'Dự án đã có cố vấn.', 409, 'PROJECT_ALREADY_HAS_MENTOR'
    );
  }
  //kiểm tra mentor tồn tại, đúng vai trò và đang hoạt động
  const mentor = await User.findById(mentorId).lean();
  if (!mentor) {
    throw createError('Mentor không tồn tại.', 404, 'MENTOR_NOT_FOUND');
  }
  if (mentor.role !== USER_ROLES.MENTOR && mentor.systemRole !== SYSTEM_ROLES.MENTOR) {
    throw createError('Người dùng không phải mentor.', 400, 'INVALID_MENTOR_ROLE');
  }
  if (mentor.status !== USER_STATUS.ACTIVE) {
    throw createError('Mentor không khả dụng.', 400, 'MENTOR_INACTIVE');
  }
  // Ràng buộc COI (chiều ngược): chặn phân công 1 tài khoản vừa là Giám khảo (đã có phiếu chấm) vừa là Cố vấn của cùng dự án
  const HumanEvaluation = require('../models/HumanEvaluation');
  const judgeEvaluation = await HumanEvaluation.findOne({ projectId, evaluatorId: mentorId }).lean();
  if (judgeEvaluation) {
    throw createError(
      'Xung đột lợi ích (COI): Tài khoản này đã là Giám khảo chấm điểm dự án, không thể đồng thời làm Cố vấn.',
      409,
      'MENTOR_JUDGE_CONFLICT'
    );
  }
  // Kiểm tra trần 2 dự án của mentor
  const activeProjectsCount = await MentorAssignment.countDocuments({
    mentorId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  });
  if (activeProjectsCount >= MAX_PROJECTS_PER_MENTOR) {
    throw createError(
      `Mentor này đã đạt giới hạn tối đa dự án cố vấn.`,
      409,
      'MENTOR_QUOTA_EXCEEDED'
    );
  }
  const runAssignTx = async (session) => {
    const now = new Date();
    const [assignment] = await MentorAssignment.create(
      [
        {
          projectId,
          mentorId,
          assignedBy: adminId,
          status: ASSIGNMENT_STATUS.ASSIGNED,
          assignedAt: now,
          startedAt: now,
          note: note || '',
        },
      ],
      { session }
    );
    await projectService.updateProjectStatus(
      projectId,
      PROJECT_STATUS.UNDER_MENTORSHIP,
      { session }
    );
    await createAuditLog({
      userId: adminId,
      action: AUDIT_ACTIONS.ASSIGN_MENTOR,
      targetEntity: AUDIT_ENTITIES.MENTOR_ASSIGNMENTS,
      targetId: assignment._id,
      oldValues: null,
      newValues: {
        mentorId,
        projectId,
        note: note || '',
        startedAt: assignment.startedAt,
      },
      session,
    });
    return {
      assignmentId: assignment._id,
      projectId: assignment.projectId,
      mentorId: assignment.mentorId,
      mentorName: mentor.fullName || mentor.profile?.fullName || '',
      status: assignment.status,
      assignedAt: assignment.assignedAt,
      startedAt: assignment.startedAt,
    };
  };

  let session;
  let result;
  try {
    session = await mongoose.startSession();
    try {
      result = await session.withTransaction(() => runAssignTx(session));
    } catch (error) {
      if (!isTransactionUnsupportedError(error)) throw error;
      console.warn('[Mentor] MongoDB không hỗ trợ transaction (standalone) -> chạy fallback không transaction.');
      result = await runAssignTx(null);
    }
  } finally {
    if (session) await session.endSession();
  }

  // Thông báo phân công cố vấn tới Giảng viên được phân công
  try {
    const projectLabel = project?.title || project?.name || project?.code || 'Dự án';
    const projectCode = project?.code ? ` (Mã: ${project.code})` : '';
    await notificationService.createForRecipients({
      eventName: 'mentor-assigned',
      eventId: `mentor-assigned:${result?.assignmentId ?? Date.now()}`,
      recipients: [mentorId],
      title: '[Phân công chuyên môn] Phân công Giảng viên cố vấn',
      message: `Ban Tổ chức phân công Thầy/Cô phụ trách cố vấn dự án «${projectLabel}»${projectCode}. Kính đề nghị truy cập hệ thống để xác nhận và triển khai hỗ trợ nhóm theo tiến độ quy định.`,
      type: 'info',
      actionUrl: `/mentor/projects/${projectId}`,
      metadata: { projectId, mentorId },
    });
  } catch (notifyError) {
    console.warn('[Mentor] Không tạo được thông báo phân công cố vấn:', notifyError.message);
  }
  return result;
}
/**
 * Phân công lại mentor cho dự án.
 * Đóng assignment cũ, tạo assignment mới trong 1 Transaction.
 * Ghi đầy đủ vết oldValues/newValues vào AuditLog để truy vết.*/
async function reassignMentorToProject({ projectId, newMentorId, adminId, reason }) {
  const project = await projectService.getProjectById(projectId);
  // Chỉ cho phép đổi cố vấn khi dự án đang ở UNDER_MENTORSHIP (hoặc IN_REVIEW/SUBMITTED đã có assignment hợp lệ)
  const REASSIGN_ELIGIBLE_STATUSES = [
    PROJECT_STATUS.UNDER_MENTORSHIP,
  ];
  if (!REASSIGN_ELIGIBLE_STATUSES.includes(project.status)) {
    throw createError(
      `Chỉ có thể phân công lại mentor khi dự án đang ở trạng thái: ${REASSIGN_ELIGIBLE_STATUSES.join(', ')}. Trạng thái hiện tại: ${project.status}.`,
      400,
      'PROJECT_NOT_ELIGIBLE_FOR_REASSIGNMENT'
    );
  }

  // Kiểm tra dự án đang có mentor active
  const currentAssignment = await MentorAssignment.findOne({
    projectId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  }).lean();
  if (!currentAssignment) {
    throw createError(
      'Dự án chưa được phân công mentor.', 404, 'NO_ACTIVE_ASSIGNMENT');}
  // Không được chọn mentor mới trùng với mentor hiện tại
  if (currentAssignment.mentorId.toString() === newMentorId) {
    throw createError(
      'Mentor mới không được trùng với mentor hiện tại.', 400, 'SAME_MENTOR_REASSIGN');}
  // Kiểm tra mentor mới tồn tại, đúng vai trò và đang hoạt động
  const newMentor = await User.findById(newMentorId).lean();
  if (!newMentor) {
    throw createError('Không tìm thấy mentor mới.', 404, 'MENTOR_NOT_FOUND');
  }
  if (newMentor.role !== USER_ROLES.MENTOR && newMentor.systemRole !== SYSTEM_ROLES.MENTOR) {
    throw createError('Người dùng mới được chọn không phải là Mentor.', 400, 'INVALID_MENTOR_ROLE');
  }
  if (newMentor.status !== USER_STATUS.ACTIVE) {
    throw createError('Mentor không hoạt động.', 400, 'MENTOR_INACTIVE');
  }
  // Kiểm tra trần 2 dự án của mentor mới
  const newMentorActiveCount = await MentorAssignment.countDocuments({
    mentorId: newMentorId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  });
  if (newMentorActiveCount >= MAX_PROJECTS_PER_MENTOR) {
    throw createError(
      `Mentor đã đạt giới hạn dự án cố vấn.`, 422, 'MENTOR_CAPACITY_EXCEEDED');}
  // Transaction: đóng assignment cũ, tạo assignment mới, ghi audit log
  // Fallback chạy không transaction khi MongoDB standalone không hỗ trợ session
  const runReassignTx = async (session) => {
    const now = new Date();
    // Đóng assignment cũ
    await MentorAssignment.findByIdAndUpdate(
      currentAssignment._id,
      { status: ASSIGNMENT_STATUS.REASSIGNED, endedAt: now },
      { session }
    );
    // Tạo assignment mới
    const [newAssignment] = await MentorAssignment.create(
      [
        {
          projectId,
          mentorId: newMentorId,
          assignedBy: adminId,
          status: ASSIGNMENT_STATUS.ASSIGNED,
          assignedAt: now,
          startedAt: now,
          note: reason,
        },
      ],
      { session }
    );
    // Ghi vết đầy đủ để truy vết lịch sử phân công
    await createAuditLog({
      userId: adminId,
      action: AUDIT_ACTIONS.REASSIGN_MENTOR,
      targetEntity: AUDIT_ENTITIES.MENTOR_ASSIGNMENTS,
      targetId: newAssignment._id,
      oldValues: {
        assignmentId: currentAssignment._id,
        mentorId: currentAssignment.mentorId,
        endedAt: now,
      },
      newValues: {
        assignmentId: newAssignment._id,
        mentorId: newMentorId,
        reason,
        startedAt: newAssignment.startedAt,
      },
      session,
    });
    return {
      previousAssignmentId: currentAssignment._id,
      newAssignmentId: newAssignment._id,
      projectId,
      newMentorId,
      newMentorName: newMentor.fullName || newMentor.profile?.fullName || '',
      reassignedAt: now,
      startedAt: newAssignment.startedAt,
    };
  };

  let session;
  let result;
  try {
    session = await mongoose.startSession();
    try {
      result = await session.withTransaction(() => runReassignTx(session));
    } catch (error) {
      if (!isTransactionUnsupportedError(error)) throw error;
      console.warn('[Mentor] MongoDB không hỗ trợ transaction (standalone) -> chạy fallback không transaction.');
      result = await runReassignTx(null);
    }
  } finally {
    if (session) await session.endSession();
  }
  return result;
}
 //Lấy toàn bộ lịch sử phân công mentor của một dự án, sắp xếp theo thời gian tạo.
async function getAssignmentHistoryByProject(projectId) {
  // Fail Fast: kiểm tra dự án tồn tại qua projectService
  await projectService.getProjectById(projectId);
  const history = await MentorAssignment.find({ projectId })
    .populate('mentorId', 'profile.fullName profile.field email')
    .populate('assignedBy', 'profile.fullName email')
    .sort({ assignedAt: 1 })
    .lean();
  return history;
}
//Lấy lịch sử Audit Log các thao tác phân công và phân công lại mentor.
async function getAuditHistory({ page = 1, limit = 10 } = {}) {
  const query = {
    action: { $in: [AUDIT_ACTIONS.ASSIGN_MENTOR, AUDIT_ACTIONS.REASSIGN_MENTOR] },
  };
  const skip = (page - 1) * limit;
  const total = await AuditLog.countDocuments(query);
  const logs = await AuditLog.find(query)
    .populate('userId', 'profile.fullName email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  return {
    logs,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalRecords: total,
    },
  };
}

// Đóng đợt cố vấn khi dự án hoàn thành.
//Có thể được gọi từ module dự án hoặc dùng độc lập khi cần kết thúc assignment.
async function completeAssignmentByProjectId(projectId, { session = null } = {}) {
  const activeAssignment = await MentorAssignment.findOne({
    projectId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  }).session(session);

  if (!activeAssignment) return null;

  activeAssignment.status = ASSIGNMENT_STATUS.COMPLETED;
  activeAssignment.endedAt = new Date();
  await activeAssignment.save({ session });
  return activeAssignment;
}

/**
 * Bảo đảm tồn tại hồ sơ Mentor cho user (FR-MENTOR-01):
 * tạo mới nếu chưa có, giữ nguyên dữ liệu nếu đã có (không ghi đè cấu hình của Mentor).
 */
const ensureMentorProfile = async (user) => {
  if (!user || user.role !== USER_ROLES.MENTOR) return null;

  return Mentor.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        email: user.email,
        fullName: user.fullName ?? '',
        expertise: [],
        fields: [],
        maxProjects: MENTOR_DEFAULT_MAX_PROJECTS,
        status: MENTOR_STATUS.ACTIVE,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
};

/** Lấy hồ sơ Mentor theo userId */
const findMentorByUserId = (userId) => Mentor.findOne({ userId });


/** Từ điển dự phòng mã lĩnh vực -> tên tiếng Việt (khớp với projectService). */
const CATEGORY_VN_FALLBACK = {
  ENV_TOUR: 'Môi trường & Du lịch',
  IT_AI: 'CNTT & Trí tuệ nhân tạo',
  EDU: 'Giáo dục & Đào tạo',
  AGRI: 'Nông nghiệp thông minh',
  ECOM: 'Thương mại điện tử',
  FIN: 'Tài chính - Kế toán',
};

const resolveProjectCategoryName = (project) => {
  if (!project) return '';
  const value = String(project.category || project.field || '').trim();
  if (!value) return '';
  return CATEGORY_VN_FALLBACK[value.toUpperCase()] || value;
};

async function listMentorAssignments(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  const q = {};
  if (query.status) {
    const statusMap = {
      'ASSIGNED': 'Assigned',
      'REASSIGNED': 'ReAssigned',
      'COMPLETED': 'Completed',
    };
    q.status = statusMap[String(query.status).toUpperCase()] || String(query.status);
  }
  if (query.mentorId) q.mentorId = query.mentorId;
  if (query.projectId) q.projectId = query.projectId;
  const [items, total] = await Promise.all([
    MentorAssignment.find(q)
      .populate({
        path: 'projectId',
        select: 'code title name category field status ownerId leaderInfo studentId',
        populate: { path: 'ownerId', select: 'fullName email studentId role' },
      })
      .populate('mentorId', 'fullName email faculty role avatarUrl')
      .populate('assignedBy', 'fullName email role')
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    MentorAssignment.countDocuments(q),
  ]);
  const mapped = items.map((a) => {
    const project = a.projectId && typeof a.projectId === 'object' ? a.projectId : null;
    const mentor = a.mentorId && typeof a.mentorId === 'object' ? a.mentorId : null;
    return {
      ...a,
      project,
      mentor,
      categoryName: resolveProjectCategoryName(project),
    };
  });
  return { items: mapped, pagination: buildPagination({ page, limit, total }) };
}

/** ---------------------------------------------------------------------------
 *  QUẢN TRÍ YÊU CẦU HỦY PHÂN CÔNG MENTOR (Admin)
 *  --------------------------------------------------------------------------*/

/** Danh sách yêu cầu hủy phân công mentor (phân trang, lọc status) */
async function listAssignmentCancellationRequests(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  const q = {};
  if (query.status) q.status = String(query.status).toLowerCase();
  const [items, total] = await Promise.all([
    AssignmentCancellationRequest.find(q)
      .populate('mentorId', 'fullName email role')
      .populate('projectId', 'title name code status ownerId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AssignmentCancellationRequest.countDocuments(q),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

/** Admin duyệt yêu cầu hủy phân công mentor */
async function reviewAssignmentCancellationRequest({ cancellationId, status, reviewNote, actor, req }) {
  const request = await AssignmentCancellationRequest.findById(cancellationId);
  if (!request) throw createError('Không tìm thấy yêu cầu hủy phân công', 404, 'CANCELLATION_REQUEST_NOT_FOUND');
  if (request.status !== 'pending') {
    throw createError('Yêu cầu đã được xem xét trước đó', 400, 'REQUEST_ALREADY_REVIEWED');
  }

  const decision = String(status).toLowerCase();
  if (!['approved', 'rejected'].includes(decision)) {
    throw createError('Trạng thái duyệt không hợp lệ', 400, 'INVALID_REVIEW_STATUS');
  }

  if (decision === 'approved') {
    // Đóng phân công mentor hiện tại của dự án (chính mentor người yêu cầu, chống IDOR)
    await MentorAssignment.findOneAndUpdate(
      { projectId: request.projectId, mentorId: request.mentorId, status: ASSIGNMENT_STATUS.ASSIGNED },
      { status: ASSIGNMENT_STATUS.COMPLETED, endedAt: new Date(), note: String(reviewNote ?? '').trim() },
    );
    // Chuyển dự án từ UNDER_MENTORSHIP về chờ phân công lại
    await Project.updateOne(
      { _id: request.projectId, status: PROJECT_STATUS.UNDER_MENTORSHIP },
      { status: PROJECT_STATUS.SUBMITTED },
    );
  }

  request.status = decision;
  request.reviewedBy = actor.id;
  request.reviewedAt = new Date();
  request.reviewNote = String(reviewNote ?? '').trim();
  await request.save();

  await createAuditLog({
    userId: actor.id,
    action: AUDIT_ACTIONS.REVIEW_ASSIGNMENT_CANCELLATION,
    targetEntity: AUDIT_TARGETS.ASSIGNMENT_CANCELLATION,
    targetId: request._id,
    oldValues: { status: 'pending' },
    newValues: { status: decision, reviewNote: request.reviewNote },
    req,
  });

  // Thông báo + email cho Mentor và Chủ nhiệm dự án
  const [project, mentor] = await Promise.all([
    Project.findById(request.projectId).lean(),
    User.findById(request.mentorId).select('fullName email').lean(),
  ]);
  const recipientEmails = [];
  const recipientIds = [];
  if (mentor) {
    recipientIds.push(mentor._id);
    recipientEmails.push(mentor.email);
  }
  const leader = project && (project.ownerId ? await User.findById(project.ownerId).select('fullName email').lean() : null);
  if (leader && leader.email) {
    recipientIds.push(leader._id);
    recipientEmails.push(leader.email);
  }

  const actionText = decision === 'approved' ? 'đã được phê duyệt' : 'đã bị từ chối';
  await notificationService.createForRecipients({
    eventName: 'assignment-cancellation-reviewed',
    eventId: `${request._id}:${Date.now()}`,
    recipients: recipientIds,
    title: `[Phân công cố vấn] Yêu cầu hủy phân công ${actionText}`,
    message: `Yêu cầu hủy phân công Giảng viên cố vấn của dự án «${project?.title || project?.name || ''}» ${actionText}.${request.reviewNote ? ` Ghi chú: ${request.reviewNote}` : ''}`,
    type: decision === 'approved' ? 'success' : 'warning',
    metadata: { projectId: request.projectId, requestId: request._id, decision },
  });

  await queueService.enqueueGenericEmail({
    to: recipientEmails.join(','),
    subject: `[SESS-CTUT] Yêu cầu hủy phân công cố vấn ${actionText}`,
    text: `Yêu cầu hủy phân công Giảng viên cố vấn của dự án «${project?.title || project?.name || ''}» ${actionText}.`,
    html: `<p>Yêu cầu hủy phân công Giảng viên cố vấn của dự án <strong>${project?.title || project?.name || ''}</strong> ${actionText}.</p>`,
    userId: actor.id,
    recipients: recipientEmails,
  });

  return { request };
}

/** ---------------------------------------------------------------------------
 *  QUẢN TRÍ HỒ SƠ MENTOR (Admin)
 *  --------------------------------------------------------------------------*/

/** Danh sách hồ sơ Mentor kèm thông tin tài khoản (Admin) */
async function getAdminMentors(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  const match = {};
  if (query.status) match.status = String(query.status);
  if (query.faculty) {
    match.faculty = { $regex: escapeRegex(String(query.faculty).trim()), $options: 'i' };
  }
  if (query.keyword) {
    const re = new RegExp(escapeRegex(String(query.keyword).trim()), 'i');
    match.$or = [{ fullName: re }, { email: re }];
  }

  // Aggregation từ bảng Mentor, khớp mentorId với User._id (userId) và phòng.trường
  // dữ liệu legacy gán mentorId = Mentor._id (tránh lệch ID giữa hai bảng).
  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'mentorassignments',
        let: { mentorUserId: '$userId', mentorProfileId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: { $in: ['$mentorId', ['$$mentorUserId', '$$mentorProfileId']] },
              status: ASSIGNMENT_STATUS.ASSIGNED,
            },
          },
          {
            $lookup: {
              from: 'projects',
              localField: 'projectId',
              foreignField: '_id',
              as: 'project',
            },
          },
          { $unwind: { path: '$project', preserveNullAndEmptyArrays: true } },
          { $match: { 'project.status': PROJECT_STATUS.UNDER_MENTORSHIP } },
          {
            $project: {
              _id: 0,
              projectId: '$project._id',
              code: '$project.code',
              title: { $ifNull: ['$project.title', '$project.name'] },
              status: '$project.status',
            },
          },
        ],
        as: 'activeAssignments',
      },
    },
    {
      $addFields: {
        activeProjectsCount: { $size: '$activeAssignments' },
        maxProjects: MAX_PROJECTS_PER_MENTOR,
        canAcceptMore: {
          $and: [
            { $eq: ['$status', MENTOR_STATUS.ACTIVE] },
            { $lt: [{ $size: '$activeAssignments' }, MAX_PROJECTS_PER_MENTOR] },
          ],
        },
        activeProjects: '$activeAssignments',
      },
    },
    {
      $project: {
        _id: '$userId',
        mentorProfileId: '$_id',
        userId: '$userId',
        email: { $ifNull: ['$user.email', '$email'] },
        fullName: { $ifNull: ['$user.fullName', '$fullName'] },
        avatarUrl: { $ifNull: ['$user.avatarUrl', ''] },
        role: { $ifNull: ['$user.role', USER_ROLES.MENTOR] },
        systemRole: { $ifNull: ['$user.systemRole', SYSTEM_ROLES.MENTOR] },
        status: 1,
        expertise: 1,
        fields: 1,
        faculty: 1,
        bio: 1,
        activeProjectsCount: 1,
        maxProjects: 1,
        canAcceptMore: 1,
        activeProjects: 1,
        createdAt: 1,
      },
    },
  ];

  // Bộ lọc pill: Tất cả / Đang hướng dẫn / Còn chỉ tiêu / Đã đủ
  if (query.availability === 'available') {
    pipeline.push({ $match: { canAcceptMore: true } });
  } else if (query.availability === 'full') {
    pipeline.push({ $match: { canAcceptMore: false, status: MENTOR_STATUS.ACTIVE } });
  } else if (query.availability === 'assigned' || query.availability === 'has-projects') {
    pipeline.push({ $match: { activeProjectsCount: { $gt: 0 } } });
  }

  const countPipeline = [...pipeline, { $count: 'total' }];
  const [countResult] = await Mentor.aggregate(countPipeline);
  const total = countResult?.total ?? 0;

  pipeline.push({ $sort: { activeProjectsCount: -1, fullName: 1 } }, { $skip: skip }, { $limit: limit });
  const items = await Mentor.aggregate(pipeline);

  return { items: items ?? [], pagination: buildPagination({ page, limit, total }) };
}

/** Cập nhật trạng thái hồ sơ Mentor (ACTIVE/INACTIVE) */
async function updateMentorStatus({ mentorId, status, actor, req }) {
  const mentor = await Mentor.findById(mentorId);
  if (!mentor) throw createError('Không tìm thấy hồ sơ Mentor', 404, 'MENTOR_NOT_FOUND');
  const previousStatus = mentor.status;
  mentor.status = status;
  await mentor.save();

  await createAuditLog({
    userId: actor.id,
    action: AUDIT_ACTIONS.UPDATE_MENTOR_STATUS,
    targetEntity: AUDIT_TARGETS.MENTOR,
    targetId: mentor._id,
    oldValues: { status: previousStatus },
    newValues: { status },
    req,
  });

  return mentor;
}

/** ---------------------------------------------------------------------------
 *  QUẢN TRÍ VINH DANH MENTOR (Admin)
 *  --------------------------------------------------------------------------*/

/** Danh sách vinh danh mentor (phân trang, lọc theo mentorId) */
async function listHonorHistories(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  const q = {};
  if (query.mentorId) q.mentorId = query.mentorId;
  const [items, total] = await Promise.all([
    HonorHistory.find(q).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    HonorHistory.countDocuments(q),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

/** Tạo vinh danh mentor (Admin) */
async function createHonorHistory({ mentorId, title, description, date, actor, req }) {
  const honor = await HonorHistory.create({
    mentorId,
    title: String(title).trim(),
    description: String(description ?? '').trim(),
    date: date ? new Date(date) : new Date(),
  });

  await createAuditLog({
    userId: actor.id,
    action: AUDIT_ACTIONS.CREATE_HONOR_HISTORY,
    targetEntity: AUDIT_TARGETS.HONOR_HISTORY,
    targetId: honor._id,
    newValues: { mentorId, title: honor.title, description: honor.description, date: honor.date },
    req,
  });

  return honor;
}

/** Admin tạo mới giảng viên cố vấn: đồng bộ User (role mentor) + hồ sơ Mentor */
async function createMentorByAdmin({ payload = {}, actor, req }) {
  const email = String(payload.email || '').trim().toLowerCase();
  const fullName = String(payload.fullName || '').trim();
  const faculty = String(payload.faculty || '').trim();
  if (!email || !fullName || !faculty) {
    throw createError('Thiếu email, họ tên hoặc khoa/đơn vị.', 400, 'MISSING_FIELDS');
  }

  const existingMentor = await Mentor.findOne({ email });
  if (existingMentor) {
    throw createError('Email này đã có hồ sơ Mentor.', 409, 'MENTOR_EMAIL_EXISTS');
  }

  let user = await User.findOne({ email });
  let createdUser = false;
  if (user) {
    if (user.role !== USER_ROLES.MENTOR) {
      throw createError('Email đã được dùng cho tài khoản khác vai trò.', 409, 'EMAIL_ALREADY_EXISTS');
    }
  } else {
    const password = payload.password || `Aa${crypto.randomBytes(6).toString('hex')}1`;
    user = new User({
      email,
      password,
      role: USER_ROLES.MENTOR,
      systemRole: SYSTEM_ROLES.MENTOR,
      fullName,
      faculty,
      status: USER_STATUS.ACTIVE,
      authProvider: AUTH_PROVIDERS.LOCAL,
      mustChangePassword: true,
    });
    await user.save();
    createdUser = true;
  }

  const mentor = await Mentor.create({
    userId: user._id,
    email,
    fullName,
    staffCode: String(payload.staffCode || '').trim(),
    faculty,
    phone: String(payload.phone || '').trim(),
    position: String(payload.position || '').trim(),
    expertise: Array.isArray(payload.expertise) ? payload.expertise : [],
    fields: Array.isArray(payload.fields) ? payload.fields : [],
    maxProjects: payload.maxProjects,
    bio: String(payload.bio || '').trim(),
    availableTimeSlots: Array.isArray(payload.availableTimeSlots) ? payload.availableTimeSlots : [],
    status: payload.status || MENTOR_STATUS.ACTIVE,
  });

  await createAuditLog({
    userId: actor.id,
    action: AUDIT_ACTIONS.CREATE_USER,
    targetEntity: AUDIT_TARGETS.MENTOR,
    targetId: mentor._id,
    newValues: { email, fullName, faculty, createdUser },
    req,
  });

  return mentor;
}

/** Admin cập nhật hồ sơ Mentor (tìm theo Mentor._id hoặc userId) đồng bộ sang User */
async function updateMentorByAdmin({ mentorId, payload = {}, actor, req }) {
  let mentor = await Mentor.findById(mentorId);
  if (!mentor) mentor = await Mentor.findOne({ userId: mentorId });
  if (!mentor) throw createError('Không tìm thấy hồ sơ Mentor', 404, 'MENTOR_NOT_FOUND');

  const mentorFields = ['fullName', 'staffCode', 'faculty', 'phone', 'position', 'expertise', 'fields', 'maxProjects', 'bio', 'availableTimeSlots', 'status'];
  const mentorUpdate = {};
  for (const field of mentorFields) {
    if (payload[field] !== undefined) mentorUpdate[field] = payload[field];
  }
  if (payload.email !== undefined) mentorUpdate.email = String(payload.email).trim().toLowerCase();

  const userUpdate = {};
  if (payload.fullName !== undefined) userUpdate.fullName = String(payload.fullName).trim();
  if (payload.status !== undefined) {
    userUpdate.status = payload.status === 'INACTIVE' ? USER_STATUS.INACTIVE : USER_STATUS.ACTIVE;
  }
  if (mentorUpdate.email) userUpdate.email = mentorUpdate.email;

  const previousStatus = mentor.status;
  Object.assign(mentor, mentorUpdate);
  await mentor.save();

  if (Object.keys(userUpdate).length) {
    await User.findByIdAndUpdate(mentor.userId, { $set: userUpdate });
  }

  await createAuditLog({
    userId: actor.id,
    action: AUDIT_ACTIONS.UPDATE_USER_PROFILE,
    targetEntity: AUDIT_TARGETS.MENTOR,
    targetId: mentor._id,
    oldValues: { status: previousStatus },
    newValues: mentorUpdate,
    req,
  });

  return mentor;
}

module.exports = {
  // --- FR-MENTOR-01 (FR01-FR04): hồ sơ Mentor ---
  ensureMentorProfile,
  findMentorByUserId,

  // --- FR05-FR08: danh sách mentor, phân công / phân công lại, lịch sử ---
  getMentors,
  getMentorById,
  assignMentorToProject,
  reassignMentorToProject,
  getAssignmentHistoryByProject,
  getAuditHistory,
  completeAssignmentByProjectId,
  listMentorAssignments,

  // --- Quản trị yêu cầu hủy phân công mentor ---
  listAssignmentCancellationRequests,
  reviewAssignmentCancellationRequest,

  // --- Quản trị hồ sơ Mentor ---
  getAdminMentors,
  createMentorByAdmin,
  updateMentorByAdmin,
  updateMentorStatus,

  // --- Quản trị vinh danh mentor ---
  listHonorHistories,
  createHonorHistory,
};

