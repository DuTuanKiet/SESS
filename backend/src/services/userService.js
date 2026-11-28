const crypto = require('crypto');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const StudentWhitelist = require('../models/StudentWhitelist');
const JudgeWhitelist = require('../models/JudgeWhitelist');
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const MentorAssignment = require('../models/MentorAssignment');
const HumanEvaluation = require('../models/HumanEvaluation');
const JudgingCouncil = require('../models/JudgingCouncil');
const tokenService = require('./tokenService');
const whitelistService = require('./whitelistService');
const judgeWhitelistService = require('./judgeWhitelistService');
const mentorService = require('./mentorService');
const notificationService = require('./notificationService');
const queueService = require('./queueService');
const mailerService = require('./mailerService');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const {
  USER_STATUS,
  USER_ROLES,
  AUTH_PROVIDERS,
  AUDIT_ACTIONS,
  AUDIT_TARGETS,
  ASSIGNMENT_STATUS,
} = require('../utils/constants');
const {
  assertEnum,
  assertRequired,
  assertEmail,
  assertOptionalString,
  assertStringArray,
  assertOptionalUrl,
  assertOptionalPhone,
} = require('../utils/validation');

/** Chuẩn hoá vai trò/trạng thái nhận từ client (SRS dùng MENTOR/ACTIVE, DB lưu chữ thường) */
const normalizeRoleInput = (role) => String(role ?? '').trim().toLowerCase();
const normalizeStatusInput = (status) => String(status ?? '').trim().toUpperCase();

/** Admin khoá / mở khoá tài khoản (có ghi AuditLog - FR14) */
const updateStatus = async ({ targetUserId, status, actor, req, reason = '', force = false }) => {
  assertEnum(normalizeStatusInput(status), Object.values(USER_STATUS), 'status');

  // ObjectId sai định dạng sẽ được Error Middleware trả về 400 INVALID_ID
  const user = await User.findById(targetUserId);
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng cần cập nhật', 'USER_NOT_FOUND');

  if (String(user._id) === String(actor.id) && status === USER_STATUS.SUSPENDED) {
    throw ApiError.badRequest('Bạn không thể tự tạm khoá tài khoản của chính mình', 'CANNOT_SUSPEND_SELF');
  }
  if (user.status === status) return { user, changed: false };

  // Chặn khóa Admin cuối cùng đang ACTIVE trong hệ thống
  if (
    status === USER_STATUS.SUSPENDED &&
    (user.role === USER_ROLES.ADMIN || user.systemRole === USER_ROLES.ADMIN)
  ) {
    const activeAdminCount = await User.countDocuments({
      $or: [{ role: USER_ROLES.ADMIN }, { systemRole: USER_ROLES.ADMIN }],
      status: USER_STATUS.ACTIVE,
      _id: { $ne: user._id },
    });
    if (activeAdminCount === 0) {
      throw ApiError.conflict('Không thể khóa Admin cuối cùng đang hoạt động trong hệ thống', 'CANNOT_SUSPEND_LAST_ADMIN');
    }
  }

  // Kiểm tra công việc đang dở của MENTOR/JUDGE trước khi khóa
  const activeWork = await countActiveWork(user);
  if (status === USER_STATUS.SUSPENDED && activeWork.blocked && !force) {
    throw ApiError.conflict(
      `Tài khoản đang có ${activeWork.total} công việc chưa hoàn thành. Vui lòng bàn giao trước hoặc xác nhận force=true.`,
      'HAS_ACTIVE_WORK',
      activeWork.counts,
    );
  }

  const previousStatus = user.status;
  user.status = status;
  await user.save();

  // Bị khoá -> thu hồi toàn bộ phiên đăng nhập ngay lập tức
  if (status === USER_STATUS.SUSPENDED) await tokenService.revokeAllSessions(user._id);

  await logAuditAction({
    actor,
    action: status === USER_STATUS.SUSPENDED ? AUDIT_ACTIONS.SUSPEND_USER : AUDIT_ACTIONS.ACTIVATE_USER,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: user._id,
    oldValues: { status: previousStatus, reason },
    newValues: { status: user.status, reason },
    req,
  });

  await notifyAccountStatusChange({ actor, user, previousStatus, reason, req });

  return { user, changed: true };
};

/** Đếm công việc chưa hoàn thành gắn với tài khoản MENTOR / JUDGE */
const countActiveWork = async (user) => {
  const counts = {};
  if (user.role === USER_ROLES.MENTOR || user.systemRole === USER_ROLES.MENTOR) {
    counts.mentorAssignments = await MentorAssignment.countDocuments({
      mentorId: user._id,
      status: ASSIGNMENT_STATUS.ASSIGNED,
    });
  }
  if (user.role === USER_ROLES.JUDGE || user.systemRole === USER_ROLES.JUDGE) {
    counts.draftEvaluations = await HumanEvaluation.countDocuments({
      evaluatorId: user._id,
      status: 'DRAFT',
    });
  }
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { blocked: total > 0, total, counts };
};

/**
 * Admin đổi vai trò hệ thống (systemRole) của user.
 * FR-MENTOR-01: khi vai trò là MENTOR -> tự động upsert hồ sơ Mentor (default expertise/fields/maxProjects/status).
 */
const updateRole = async ({ targetUserId, role, actor, req, reason = '', force = false }) => {
  const normalizedRole = normalizeRoleInput(role);
  assertEnum(normalizedRole, Object.values(USER_ROLES), 'role');

  const user = await User.findById(targetUserId);
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng cần cập nhật', 'USER_NOT_FOUND');

  if (String(user._id) === String(actor.id) && normalizedRole !== USER_ROLES.ADMIN) {
    throw ApiError.badRequest('Bạn không thể tự hạ quyền của chính mình', 'CANNOT_CHANGE_OWN_ROLE');
  }

  const previousRole = user.role;
  if (previousRole === normalizedRole) {
    const mentor = await mentorService.ensureMentorProfile(user);
    return { user, mentor, changed: false };
  }

  // Chặn hạ quyền Admin cuối cùng đang ACTIVE trong hệ thống
  if (previousRole === USER_ROLES.ADMIN && normalizedRole !== USER_ROLES.ADMIN) {
    const activeAdminCount = await User.countDocuments({
      $or: [{ role: USER_ROLES.ADMIN }, { systemRole: USER_ROLES.ADMIN }],
      status: USER_STATUS.ACTIVE,
      _id: { $ne: user._id },
    });
    if (activeAdminCount === 0) {
      throw ApiError.conflict('Không thể hạ quyền Admin cuối cùng đang hoạt động trong hệ thống', 'CANNOT_SUSPEND_LAST_ADMIN');
    }
  }

  // Kiểm tra công việc đang dở trước khi đổi role khỏi MENTOR/JUDGE
  const activeWork = await countActiveWork(user);
  if (activeWork.blocked && !force) {
    throw ApiError.conflict(
      `Tài khoản đang có ${activeWork.total} công việc chưa hoàn thành. Vui lòng bàn giao trước hoặc xác nhận force=true.`,
      'HAS_ACTIVE_WORK',
      activeWork.counts,
    );
  }

  user.role = normalizedRole;
  await user.save();

  const mentor = await mentorService.ensureMentorProfile(user);

  // Đồng bộ bản ghi JudgeWhitelist khi chuyển sang vai trò JUDGE
  if (normalizedRole === USER_ROLES.JUDGE) {
    const inWhitelist = await judgeWhitelistService.isJudgeInWhitelist(user.email);
    if (!inWhitelist) {
      let staffCode = String(user.email)
        .split('@')[0]
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      if (!staffCode) staffCode = `JUDGE${String(user._id).slice(-6)}`;
      try {
        await JudgeWhitelist.create({
          fullName: user.fullName || String(user.email).split('@')[0],
          staffCode,
          email: user.email,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CHANGE_USER_ROLE,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: user._id,
    oldValues: { role: previousRole, reason },
    newValues: { role: user.role, reason, mentorProfileReady: Boolean(mentor) },
    req,
  });

  await notifyAccountRoleChange({ actor, user, previousRole, reason, req });

  return { user, mentor, changed: true };
};

/** Admin tạo tài khoản mới (hệ thống KHÔNG có API đăng ký tự do) */
const createUser = async ({ payload = {}, actor, req }) => {
  const email = assertEmail(payload.email);
  const role = payload.role
    ? assertEnum(normalizeRoleInput(payload.role), Object.values(USER_ROLES), 'role')
    : USER_ROLES.STUDENT;
  const password = assertRequired(payload.password, 'password');
  if (password.length < 8) {
    throw ApiError.badRequest('"password" phải có tối thiểu 8 ký tự', 'INVALID_PASSWORD');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) throw ApiError.conflict('Email này đã được sử dụng', 'EMAIL_ALREADY_EXISTS');

  // Tài khoản sinh viên bắt buộc phải có trong danh sách của trường
  let faculty = '';
  if (role === USER_ROLES.STUDENT) {
    const whitelistStudent = await whitelistService.assertStudentInWhitelist(email);
    faculty = whitelistStudent.faculty ?? '';
  }

  const user = new User({
    email,
    password,
    role,
    fullName: payload.fullName?.trim() ?? '',
    studentId: payload.studentId?.trim() || undefined,
    faculty,
    status: USER_STATUS.ACTIVE,
    authProvider: AUTH_PROVIDERS.LOCAL,
    isEmailVerified: Boolean(payload.isEmailVerified),
  });
  await user.save();

  // FR-MENTOR-01: tạo tài khoản mentor -> tự khởi tạo hồ sơ Mentor
  const mentor = await mentorService.ensureMentorProfile(user);

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_USER,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: user._id,
    newValues: { email: user.email, role: user.role, mentorProfileReady: Boolean(mentor) },
    req,
  });

  return { user, mentor };
};

/**
 * Admin đặt lại mật khẩu của tài khoản:
 * - Nếu có password -> ghi trực tiếp rồi thu hồi phiên.
 * - Nếu sendResetEmail -> sinh token reset, gửi mail, thu hồi phiên.
 */
const resetUserPassword = async ({ targetUserId, actor, req, newPassword, mustChangePassword = false, sendEmail = false, reason = '' }) => {
  const user = await User.findById(targetUserId);
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng cần đặt lại mật khẩu', 'USER_NOT_FOUND');

  let resetLink = null;
  if (newPassword) {
    user.password = newPassword;
    user.mustChangePassword = Boolean(mustChangePassword);
    user.passwordChangedAt = new Date();
    user.authProvider = AUTH_PROVIDERS.LOCAL;
    await user.save();
  } else if (sendEmail) {
    const resetToken = tokenService.signPasswordResetToken(user._id);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    resetLink = `${frontendUrl}/auth/reset-password?token=${resetToken}`;
  }

  await tokenService.revokeAllSessions(user._id);

  if (sendEmail) {
    try {
      await mailerService.sendResetPasswordEmail(
        user.email,
        { fullName: user.fullName },
        resetLink,
        env.otp.expiresInMinutes,
        user._id,
      );
    } catch (e) { /* ignore smtp errors */ }
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.RESET_USER_PASSWORD,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: user._id,
    oldValues: {},
    newValues: { passwordChanged: Boolean(newPassword), mustChangePassword: Boolean(mustChangePassword), sendEmail, reason },
    req,
  });

  return { user, resetLink };
};

/** Chi tiết hồ sơ người dùng cho Admin (trạng thái whitelist, số lượng công việc liên quan) */
const getUserDetail = async (targetUserId) => {
  const user = await User.findById(targetUserId).select('-password -passwordHash -refreshTokens').lean();
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng', 'USER_NOT_FOUND');

  const [studentWhitelist, judgeWhitelist, relatedProjects] = await Promise.all([
    StudentWhitelist.findOne({ email: user.email }).lean(),
    JudgeWhitelist.findOne({ email: user.email }).lean(),
    (async () => {
      const projects = await Project.find({
        $or: [
          { ownerId: user._id },
          { 'members.userId': user._id },
        ],
      }).select('_id code title status level').lean();

      const memberProjects = await ProjectMember.find({ userId: user._id, status: 'ACCEPTED' })
        .select('projectId')
        .lean();
      const memberProjectIds = memberProjects.map((m) => String(m.projectId));
      for (const pid of memberProjectIds) {
        if (!projects.some((p) => String(p._id) === pid)) {
          const p = await Project.findById(pid).select('_id code title status level').lean();
          if (p) projects.push(p);
        }
      }

      const mentorAssignments = await MentorAssignment.find({ mentorId: user._id, status: 'Assigned' })
        .select('projectId')
        .lean();
      const mentorProjectIds = mentorAssignments.map((m) => String(m.projectId));
      for (const pid of mentorProjectIds) {
        if (!projects.some((p) => String(p._id) === pid)) {
          const p = await Project.findById(pid).select('_id code title status level').lean();
          if (p) projects.push(p);
        }
      }

       const judgeCouncils = await JudgingCouncil.find({
         $or: [{ chairEmail: user.email }, { secretaryEmail: user.email }, { memberEmails: user.email }],
       }).lean();
       const judgeEvals = await HumanEvaluation.find({ evaluatorId: user._id }).select('projectId').lean();
       const judgeProjectIds = judgeEvals.map((e) => String(e.projectId));
       for (const pid of judgeProjectIds) {
         if (!projects.some((p) => String(p._id) === pid)) {
           const p = await Project.findById(pid).select('_id code title status level').lean();
           if (p) projects.push(p);
         }
       }

       return projects.map((p) => ({
         _id: p._id,
         code: p.code,
         title: p.title,
         status: p.status,
         level: p.level,
         roleInProject: p.ownerId && String(p.ownerId) === String(user._id)
           ? 'Trưởng nhóm'
           : (mentorAssignments.some((m) => String(m.projectId) === String(p._id)) ? 'Giảng viên cố vấn'
             : (judgeProjectIds.includes(String(p._id)) ? 'Ban Giám khảo' : 'Thành viên')),
       }));
    })(),
  ]);

  return {
    user,
    studentWhitelist,
    judgeWhitelist,
    relatedProjects,
    stats: {
      projectCount: relatedProjects.length,
      assignmentCount: relatedProjects.filter((p) => p.roleInProject === 'Cố vấn').length,
      evaluationCount: 0,
      totalRelated: relatedProjects.length,
    },
  };
};

/** Thông báo + email khi tài khoản bị khóa/mở khóa */
const notifyAccountStatusChange = async ({ actor, user, previousStatus, reason, _req }) => {
  const isSuspended = user.status === USER_STATUS.SUSPENDED;
  const title = isSuspended ? '[Thông báo tài khoản] Tài khoản đã bị tạm khóa' : '[Thông báo tài khoản] Tài khoản đã được mở khóa';
  const message = isSuspended
    ? `Tài khoản ${user.email} đã bị tạm khóa.${reason ? ` Lý do: ${reason}` : ''} Đề nghị liên hệ Ban Tổ chức để được hỗ trợ.`
    : `Tài khoản ${user.email} đã được mở khóa.${reason ? ` Lý do: ${reason}` : ''} Quý vị có thể đăng nhập và tiếp tục sử dụng hệ thống.`;

  await notificationService.createForRecipients({
    eventName: user.status === USER_STATUS.SUSPENDED ? AUDIT_ACTIONS.SUSPEND_USER : AUDIT_ACTIONS.ACTIVATE_USER,
    eventId: `${user._id}:${Date.now()}`,
    recipients: [user._id],
    title,
    message,
    type: 'warning',
    actionUrl: '/profile',
    metadata: { userId: user._id, previousStatus, currentStatus: user.status, reason },
  });

  await queueService.enqueueGenericEmail({
    to: user.email,
    subject: title,
    text: message,
    html: `<p>${message}</p>`,
    userId: actor.id,
    recipients: [user.email],
  });
};

/** Thông báo + email khi tài khoản đổi vai trò */
const notifyAccountRoleChange = async ({ actor, user, previousRole, reason, _req }) => {
  const title = '[Thông báo tài khoản] Vai trò tài khoản đã được thay đổi';
  const message = `Vai trò của tài khoản ${user.email} đã được thay đổi từ "${previousRole}" sang "${user.role}".${reason ? ` Lý do: ${reason}` : ''} Đề nghị đăng nhập lại để cập nhật quyền truy cập.`;

  await notificationService.createForRecipients({
    eventName: AUDIT_ACTIONS.CHANGE_USER_ROLE,
    eventId: `${user._id}:${Date.now()}`,
    recipients: [user._id],
    title,
    message,
    type: 'info',
    actionUrl: '/profile',
    metadata: { userId: user._id, previousRole, currentRole: user.role, reason },
  });

  await queueService.enqueueGenericEmail({
    to: user.email,
    subject: title,
    text: message,
    html: `<p>${message}</p>`,
    userId: actor.id,
    recipients: [user.email],
  });
};

/** Trường do nhà trường quản lý - sinh viên KHÔNG được sửa */
const SCHOOL_MANAGED_FIELDS = ['email', 'fullName', 'studentId', 'className', 'faculty', 'advisorEmail'];

/** Trường bổ trợ sinh viên được phép cập nhật */
const EDITABLE_PROFILE_FIELDS = ['bio', 'skills', 'phone', 'avatarUrl', 'socialLinks'];

const SOCIAL_LINK_FIELDS = ['facebook', 'github', 'linkedin', 'website'];

/** Validate riêng cho socialLinks */
const assertSocialLinks = (value) => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw ApiError.badRequest('"socialLinks" phải là object', 'INVALID_FIELD');
  }

  return Object.entries(value).reduce((result, [key, url]) => {
    if (!SOCIAL_LINK_FIELDS.includes(key)) {
      throw ApiError.badRequest(`"socialLinks.${key}" không được hệ thống hỗ trợ`, 'INVALID_FIELD');
    }
    result[key] = assertOptionalUrl(url, `socialLinks.${key}`);
    return result;
  }, {});
};

/**
 * Lấy hồ sơ cá nhân, tự khởi tạo ở lần truy cập đầu tiên (FR02).
 * Nhóm trường chính thức luôn được đồng bộ từ User (master) trước, rồi mới fallback sang StudentWhitelist.
 */
const ensureProfile = async (user) => {
  const whitelistStudent = await whitelistService.findStudentByEmail(user.email);
  // Ưu tiên giá trị không rỗng: User (master) -> StudentWhitelist -> rỗng
  const pickNonEmpty = (...values) => values.find((v) => v && String(v).trim() !== '') ?? '';
  const officialData = {
    email: user.email,
    fullName: pickNonEmpty(user.fullName, whitelistStudent?.fullName),
    studentId: pickNonEmpty(user.studentId, whitelistStudent?.studentId),
    className: pickNonEmpty(user.className, whitelistStudent?.className),
    faculty: pickNonEmpty(user.faculty, whitelistStudent?.faculty),
    advisorEmail: pickNonEmpty(user.advisorEmail, whitelistStudent?.advisorEmail),
    phone: pickNonEmpty(user.phoneNumber, whitelistStudent?.phone),
  };

  const existingProfile = await UserProfile.findOne({ userId: user._id });
  if (!existingProfile) {
    return UserProfile.create({ userId: user._id, ...officialData });
  }

  existingProfile.set(officialData);
  await existingProfile.save();
  return existingProfile;
};

/** GET /users/profile/me */
const getMyProfileDetail = async (user) => ({ profile: await ensureProfile(user) });

/** PUT /users/profile/me - chỉ cho phép cập nhật thông tin bổ trợ */
const updateMyProfileDetail = async (user, payload = {}) => {
  const blockedFields = SCHOOL_MANAGED_FIELDS.filter((field) => payload[field] !== undefined);
  if (blockedFields.length) {
    throw ApiError.badRequest(
      `Không thể thay đổi thông tin do nhà trường quản lý: ${blockedFields.join(', ')}`,
      'SCHOOL_MANAGED_FIELD',
    );
  }

  const unknownFields = Object.keys(payload).filter((field) => !EDITABLE_PROFILE_FIELDS.includes(field));
  if (unknownFields.length) {
    throw ApiError.badRequest(`Trường không được phép cập nhật: ${unknownFields.join(', ')}`, 'INVALID_FIELD');
  }

  const profile = await ensureProfile(user);
  const data = {};

  if (payload.bio !== undefined) data.bio = assertOptionalString(payload.bio, 'bio', 1000) ?? '';
  if (payload.skills !== undefined) data.skills = assertStringArray(payload.skills, 'skills');
  if (payload.phone !== undefined) data.phone = assertOptionalPhone(payload.phone);
  if (payload.avatarUrl !== undefined) data.avatarUrl = assertOptionalUrl(payload.avatarUrl, 'avatarUrl');
  if (payload.socialLinks !== undefined) {
    const currentLinks = profile.socialLinks?.toObject?.() ?? {};
    data.socialLinks = { ...currentLinks, ...assertSocialLinks(payload.socialLinks) };
  }

  if (!Object.keys(data).length) {
    throw ApiError.badRequest('Không có thông tin nào để cập nhật', 'NOTHING_TO_UPDATE');
  }

  profile.set(data);
  await profile.save();
  return { profile };
};

/**
 * Admin cập nhật thông tin tài khoản sinh viên (fullName, studentId, className, faculty, phoneNumber, advisorEmail)
 * và đồng bộ 3 chiều: User (master) → UserProfile + StudentWhitelist
 */
const updateUserProfile = async ({ targetUserId, payload = {}, actor, req }) => {
  const user = await User.findById(targetUserId);
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng', 'USER_NOT_FOUND');

  // Chỉ cho phép cập nhật các trường quản lý bởi nhà trường
  const allowedFields = ['fullName', 'studentId', 'className', 'faculty', 'phoneNumber', 'advisorEmail'];
  const updates = {};
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] = typeof payload[field] === 'string' ? payload[field].trim() : payload[field];
    }
  }

  if (!Object.keys(updates).length) {
    throw ApiError.badRequest('Không có thông tin nào để cập nhật', 'NOTHING_TO_UPDATE');
  }

  // Kiểm tra trùng studentId
  if (updates.studentId) {
    const existing = await User.findOne({ studentId: updates.studentId, _id: { $ne: user._id } });
    if (existing) throw ApiError.conflict('Mã số sinh viên đã được sử dụng', 'STUDENT_ID_EXISTS');
  }

  // Lưu thay đổi vào User (master)
  Object.assign(user, updates);
  await user.save();

  // Đồng bộ sang StudentWhitelist (theo email, case-insensitive)
  const whitelistStudent = await StudentWhitelist.findOne({ email: user.email });
  if (whitelistStudent) {
    const whitelistUpdates = {};
    if (updates.fullName !== undefined) whitelistUpdates.fullName = updates.fullName;
    if (updates.studentId !== undefined) whitelistUpdates.studentId = updates.studentId;
    if (updates.className !== undefined) whitelistUpdates.className = updates.className;
    if (updates.faculty !== undefined) whitelistUpdates.faculty = updates.faculty;
    if (updates.phoneNumber !== undefined) whitelistUpdates.phone = updates.phoneNumber;
    if (updates.advisorEmail !== undefined) whitelistUpdates.advisorEmail = updates.advisorEmail.toLowerCase();

    if (Object.keys(whitelistUpdates).length) {
      Object.assign(whitelistStudent, whitelistUpdates);
      await whitelistStudent.save();
    }
  }

  // Đồng bộ sang UserProfile (upsert: true theo userId)
  const profileUpdates = {};
  if (updates.fullName !== undefined) profileUpdates.fullName = updates.fullName;
  if (updates.studentId !== undefined) profileUpdates.studentId = updates.studentId;
  if (updates.className !== undefined) profileUpdates.className = updates.className;
  if (updates.faculty !== undefined) profileUpdates.faculty = updates.faculty;
  if (updates.advisorEmail !== undefined) profileUpdates.advisorEmail = updates.advisorEmail.toLowerCase();
  if (updates.phoneNumber !== undefined) profileUpdates.phone = updates.phoneNumber;

  if (Object.keys(profileUpdates).length) {
    await UserProfile.findOneAndUpdate(
      { userId: user._id },
      { $set: profileUpdates },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // Ghi audit log
  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.UPDATE_USER_PROFILE,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: user._id,
    newValues: updates,
    req,
  });

  return { user, synced: true };
};

/** Chấp nhận Cam kết Bảo mật Thông tin (Digital NDA) cho tài khoản BGK */
const acceptNda = async (user, version = '') => {
  const targetUser = await User.findById(user._id);
  if (!targetUser) {
    throw ApiError.notFound('Không tìm thấy tài khoản', 'USER_NOT_FOUND');
  }

  // Chỉ tài khoản có vai trò JUDGE mới được phép chấp nhận NDA
  if (targetUser.role !== USER_ROLES.JUDGE && targetUser.systemRole !== USER_ROLES.JUDGE) {
    throw ApiError.forbidden('Chỉ tài khoản Ban Giám khảo (JUDGE) mới được chấp nhận Cam kết Bảo mật Thông tin', 'ONLY_JUDGE_CAN_ACCEPT_NDA');
  }

  // Kiểm tra email có trong JudgeWhitelist
  await judgeWhitelistService.assertJudgeInWhitelist(targetUser.email);

  targetUser.ndaAccepted = true;
  targetUser.ndaAcceptedAt = new Date();
  targetUser.ndaVersion = String(version ?? '').trim() || 'v1.0';
  await targetUser.save();

  await logAuditAction({
    actor: targetUser,
    action: AUDIT_ACTIONS.ACCEPT_NDA,
    targetEntity: AUDIT_TARGETS.USER,
    targetId: targetUser._id,
    oldValues: { ndaAccepted: false },
    newValues: { ndaAccepted: true, ndaVersion: targetUser.ndaVersion, ndaAcceptedAt: targetUser.ndaAcceptedAt },
    req: undefined,
  });

  return targetUser;
};

/** Vai trò hợp lệ khi import tài khoản hàng loạt */
const IMPORTABLE_ROLES = Object.freeze([
  USER_ROLES.STUDENT,
  USER_ROLES.MENTOR,
  USER_ROLES.JUDGE,
  USER_ROLES.ADMIN,
]);

/** Sinh mật khẩu tạm mạnh ngẫu nhiên (có hoa/thường/số, đủ 8+ ký tự) */
const generateTempPassword = () => {
  const raw = crypto.randomBytes(18).toString('base64').replace(/[^a-zA-Z0-9]/g, '');
  return `A1${raw}`.slice(0, 20);
};

/** Đồng bộ bản ghi Whitelist theo vai trò (Zero-Trust) - best-effort, không làm hỏng import */
const syncWhitelistForImport = async (user) => {
  if (user.role === USER_ROLES.STUDENT && user.studentId) {
    await StudentWhitelist.findOneAndUpdate(
      { email: user.email },
      {
        $setOnInsert: {
          email: user.email,
          studentId: user.studentId,
          fullName: user.fullName || '',
          className: user.className || '',
          faculty: user.faculty || '',
          isActivated: true,
          activatedAt: new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  if (user.role === USER_ROLES.JUDGE) {
    let staffCode = String(user.email).split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!staffCode) staffCode = `JUDGE${String(user._id).slice(-6)}`;
    await JudgeWhitelist.findOneAndUpdate(
      { email: user.email },
      {
        $setOnInsert: {
          fullName: user.fullName || String(user.email).split('@')[0],
          staffCode,
          email: user.email,
          faculty: user.faculty || '',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
};

/** Đẩy job email thông báo tài khoản mới (non-blocking, bắt lỗi) */
const notifyNewImportedAccount = (user, plainPassword, actor) => {
  try {
    const message = `Ban Tổ chức đã cấp tài khoản ${user.email} (vai trò ${user.role}) trên Cổng thông tin SESS-CTUT. Mật khẩu tạm thời: ${plainPassword}. Đề nghị đổi mật khẩu ngay sau khi đăng nhập để bảo đảm an toàn.`;
    queueService
      .enqueueGenericEmail({
        to: user.email,
        subject: '[SESS-CTUT] Thông báo cấp tài khoản truy cập hệ thống',
        text: message,
        html: `<p>${message}</p>`,
        userId: actor?.id ?? actor?._id ?? null,
        recipients: [user.email],
      })
      .catch((error) => console.error(`[ImportUsers] Không gửi được email cho ${user.email}: ${error.message}`));
  } catch (error) {
    console.error(`[ImportUsers] Lỗi khởi tạo email cho ${user.email}: ${error.message}`);
  }
};

/** Admin import tài khoản hàng loạt từ rows Excel/CSV (kèm đồng bộ whitelist Zero-Trust) */
const importUsersFromRows = async (rows, { actor, req, dryRun = false } = {}) => {
  const list = Array.isArray(rows) ? rows : [];
  const result = { totalRows: list.length, createdCount: 0, skippedCount: 0, errors: [], dryRun };

  for (let index = 0; index < list.length; index += 1) {
    const raw = list[index] || {};
    const rowNo = index + 1;
    const emailRaw = raw.email ?? raw.Email ?? raw.email;
    try {
      const email = assertEmail(emailRaw);

      const role = normalizeRoleInput(raw.role ?? raw['Vai trò'] ?? raw['vai trò'] ?? '');
      if (!IMPORTABLE_ROLES.includes(role)) {
        throw ApiError.badRequest(
          `"role" không hợp lệ. Chỉ chấp nhận: ${IMPORTABLE_ROLES.join(', ')}`,
          'INVALID_ROLE',
        );
      }

      const existing = await User.findOne({ email }).select('_id').lean();
      if (existing) {
        result.skippedCount += 1;
        result.errors.push({ row: rowNo, email, reason: 'Email already exists' });
        continue;
      }

      let password = String(raw.password ?? raw.Password ?? '').trim();
      if (password && password.length < 8) {
        throw ApiError.badRequest('"password" phải có tối thiểu 8 ký tự', 'INVALID_PASSWORD');
      }
      if (!password) password = generateTempPassword();

      if (dryRun) {
        result.createdCount += 1;
        continue;
      }

      const user = new User({
        email,
        password,
        role,
        fullName: String(raw.fullName ?? raw['Họ tên'] ?? raw['họ tên'] ?? '').trim(),
        studentId: String(raw.studentId ?? raw.MSSV ?? '').trim() || undefined,
        faculty: String(raw.faculty ?? raw['Khoa'] ?? raw.khoa ?? '').trim(),
        className: String(raw.className ?? raw['Lớp'] ?? raw.lop ?? '').trim(),
        status: USER_STATUS.ACTIVE,
        authProvider: AUTH_PROVIDERS.LOCAL,
      });
      await user.save();

      try {
        await syncWhitelistForImport(user);
      } catch (whitelistError) {
        console.error(`[ImportUsers] Lỗi đồng bộ whitelist cho ${email}: ${whitelistError.message}`);
      }

      notifyNewImportedAccount(user, password, actor);

      result.createdCount += 1;
    } catch (error) {
      result.skippedCount += 1;
      result.errors.push({ row: rowNo, email: String(emailRaw ?? ''), reason: error.message });
    }
  }

  if (!dryRun) {
    await logAuditAction({
      actor,
      action: AUDIT_ACTIONS.IMPORT_USERS,
      targetEntity: AUDIT_TARGETS.USER,
      targetId: null,
      newValues: { totalRows: result.totalRows, created: result.createdCount, skipped: result.skippedCount },
      req,
    });
  }

  return result;
};

module.exports = {
  updateStatus,
  updateRole,
  createUser,
  importUsersFromRows,
  resetUserPassword,
  getMyProfileDetail,
  updateMyProfileDetail,
  acceptNda,
  getUserDetail,
  updateUserProfile,
};
