const StudentWhitelist = require('../models/StudentWhitelist');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const ApiError = require('../utils/apiError');
const { normalizeEmail, escapeRegex } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { buildPagination } = require('../utils/pagination');
const {
  STUDENT_NOT_IN_WHITELIST_MESSAGE,
  AUDIT_ACTIONS,
  AUDIT_TARGETS,
  FINISHED_PROJECT_STATUSES,
} = require('../utils/constants');

/**
 * Tìm thông tin sinh viên trong danh sách nhà trường (null nếu không tồn tại).
 * @param {string} email
 * @param {object} [options]
 * @param {import('mongoose').ClientSession} [options.session]
 */
const findStudentByEmail = (email, { session } = {}) => {
  const query = StudentWhitelist.findOne({ email: normalizeEmail(email) });
  if (session) query.session(session);
  return query;
};

/**
 * BẮT BUỘC: email sinh viên phải có trong danh sách sinh viên của trường mới được tiếp tục.
 * Fail fast: chặn ngay với 403 STUDENT_NOT_IN_WHITELIST kèm hướng dẫn liên hệ CVHT.
 */
const assertStudentInWhitelist = async (email) => {
  const student = await findStudentByEmail(email);

  // Fail fast: 404 + mã lỗi riêng, TUYỆT ĐỐI không sinh OTP / gửi email ở nhánh này
  if (!student) {
    throw ApiError.notFound(STUDENT_NOT_IN_WHITELIST_MESSAGE, 'STUDENT_NOT_IN_WHITELIST');
  }

  return student;
};

/**
 * Đánh dấu sinh viên đã kích hoạt tài khoản (lần đầu đăng nhập/kích hoạt thành công).
 * Không ném lỗi nếu bản ghi không tồn tại để không làm hỏng luồng đăng nhập.
 */
const markActivated = async (email) => {
  try {
    await StudentWhitelist.updateOne(
      { email: normalizeEmail(email) },
      { $set: { activatedAt: new Date() } },
    );
  } catch {
    /* best-effort: không chặn đăng nhập vì lỗi đánh dấu */
  }
};

/** -----------------------------------------------------------------------------------
 *  QUẢN TRỊ DANH SÁCH TRẮNG SINH VIÊN (Admin)
 *  ----------------------------------------------------------------------------------*/

/** Danh sách trắng sinh viên: phân trang + tìm kiếm (escape regex tránh injeciton) */
const getStudentWhitelist = async ({
  page = 1,
  limit = 20,
  keyword,
  email,
  studentId,
  fullName,
  faculty,
  className,
  isActivated,
} = {}) => {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(100, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;
  const conditions = [];

  const addStringFilter = (field, value) => {
    if (value === undefined || value === null || String(value).trim() === '') return;
    conditions.push({ [field]: new RegExp(escapeRegex(String(value).trim()), 'i') });
  };

  addStringFilter('email', email);
  addStringFilter('studentId', studentId);
  addStringFilter('fullName', fullName);
  addStringFilter('faculty', faculty);
  addStringFilter('className', className);

  if (keyword) {
    const re = new RegExp(escapeRegex(String(keyword).trim()), 'i');
    conditions.push({ $or: [{ email: re }, { studentId: re }, { fullName: re }, { faculty: re }, { className: re }] });
  }

  if (isActivated === true) {
    conditions.push({ activatedAt: { $ne: null } });
  } else if (isActivated === false) {
    conditions.push({ $or: [{ activatedAt: null }, { activatedAt: { $exists: false } }] });
  }

  const query = conditions.length ? { $and: conditions } : {};

  const [records, total] = await Promise.all([
    StudentWhitelist.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    StudentWhitelist.countDocuments(query),
  ]);

  return {
    records,
    pagination: buildPagination({ page: pageNum, limit: limitNum, total }),
  };
};

/** Thêm 1 sinh viên vào danh sách trắng */
const createStudentWhitelist = async (payload, { actor, req } = {}) => {
  const normalizedEmail = normalizeEmail(payload.email);
  const studentId = String(payload.studentId ?? '').trim();

  const existing = await StudentWhitelist.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('Email đã có trong danh sách trắng sinh viên', 'STUDENT_WHITELIST_EMAIL_EXISTS');
  }
  const existingId = await StudentWhitelist.findOne({ studentId });
  if (existingId) {
    throw ApiError.conflict('Mã số sinh viên đã có trong danh sách trắng', 'STUDENT_WHITELIST_STUDENT_ID_EXISTS');
  }

  const record = await StudentWhitelist.create({
    email: normalizedEmail,
    studentId,
    fullName: String(payload.fullName ?? '').trim(),
    className: String(payload.className ?? '').trim(),
    faculty: String(payload.faculty ?? '').trim(),
    phone: String(payload.phone ?? '').trim(),
    advisorEmail: normalizeEmail(payload.advisorEmail ?? ''),
  });

  // Đồng bộ 3 chiều: StudentWhitelist -> User & UserProfile (nếu user đã tồn tại)
  const user = await User.findOne({ email: normalizedEmail });
  if (user) {
    const userUpdates = {
      fullName: record.fullName,
      studentId: record.studentId,
      className: record.className,
      faculty: record.faculty,
      phoneNumber: record.phone,
      advisorEmail: record.advisorEmail,
    };
    Object.assign(user, userUpdates);
    await user.save();

    // Đồng bộ sang UserProfile
    let userProfile = await UserProfile.findOne({ userId: user._id });
    if (!userProfile) {
      userProfile = await UserProfile.create({
        userId: user._id,
        email: user.email,
        fullName: record.fullName,
        studentId: record.studentId,
        className: record.className,
        faculty: record.faculty,
        advisorEmail: record.advisorEmail,
        phone: record.phone,
      });
    } else {
      Object.assign(userProfile, {
        fullName: record.fullName,
        studentId: record.studentId,
        className: record.className,
        faculty: record.faculty,
        advisorEmail: record.advisorEmail,
        phone: record.phone,
      });
      await userProfile.save();
    }
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_STUDENT_WHITELIST,
    targetEntity: AUDIT_TARGETS.STUDENT_WHITELIST,
    targetId: record._id,
    newValues: {
      email: record.email,
      studentId: record.studentId,
      fullName: record.fullName,
      className: record.className,
      faculty: record.faculty,
    },
    req,
  });

  return record;
};

/** Cập nhật thông tin sinh viên trong danh sách trắng */
const updateStudentWhitelist = async (studentWhitelistId, payload, { actor, req } = {}) => {
  const record = await StudentWhitelist.findById(studentWhitelistId);
  if (!record) {
    throw ApiError.notFound('Không tìm thấy bản ghi trong danh sách trắng sinh viên', 'STUDENT_WHITELIST_NOT_FOUND');
  }

  if (payload.email !== undefined) {
    const normalizedEmail = normalizeEmail(payload.email);
    const existing = await StudentWhitelist.findOne({ email: normalizedEmail, _id: { $ne: record._id } });
    if (existing) {
      throw ApiError.conflict('Email đã được dùng bởi bản ghi khác trong danh sách trắng', 'STUDENT_WHITELIST_EMAIL_EXISTS');
    }
    record.email = normalizedEmail;
  }
  if (payload.studentId !== undefined) {
    const studentId = String(payload.studentId).trim();
    const existing = await StudentWhitelist.findOne({ studentId, _id: { $ne: record._id } });
    if (existing) {
      throw ApiError.conflict('Mã số sinh viên đã được dùng bởi bản ghi khác', 'STUDENT_WHITELIST_STUDENT_ID_EXISTS');
    }
    record.studentId = studentId;
  }
  if (payload.fullName !== undefined) record.fullName = String(payload.fullName).trim();
  if (payload.className !== undefined) record.className = String(payload.className).trim();
  if (payload.faculty !== undefined) record.faculty = String(payload.faculty).trim();
  if (payload.phone !== undefined) record.phone = String(payload.phone).trim();
  if (payload.advisorEmail !== undefined) record.advisorEmail = normalizeEmail(payload.advisorEmail);

  await record.save();

  // Đồng bộ 3 chiều: StudentWhitelist -> User & UserProfile
  const user = await User.findOne({ email: record.email });
  if (user) {
    const userUpdates = {};
    if (payload.fullName !== undefined) userUpdates.fullName = record.fullName;
    if (payload.studentId !== undefined) userUpdates.studentId = record.studentId;
    if (payload.className !== undefined) userUpdates.className = record.className;
    if (payload.faculty !== undefined) userUpdates.faculty = record.faculty;
    if (payload.phone !== undefined) userUpdates.phoneNumber = record.phone;
    if (payload.advisorEmail !== undefined) userUpdates.advisorEmail = record.advisorEmail;

    if (Object.keys(userUpdates).length) {
      Object.assign(user, userUpdates);
      await user.save();
    }

    // Đồng bộ sang UserProfile
    const userProfile = await UserProfile.findOne({ userId: user._id });
    if (userProfile) {
      const profileUpdates = {};
      if (payload.fullName !== undefined) profileUpdates.fullName = record.fullName;
      if (payload.studentId !== undefined) profileUpdates.studentId = record.studentId;
      if (payload.className !== undefined) profileUpdates.className = record.className;
      if (payload.faculty !== undefined) profileUpdates.faculty = record.faculty;
      if (payload.advisorEmail !== undefined) profileUpdates.advisorEmail = record.advisorEmail;
      if (payload.phone !== undefined) profileUpdates.phone = record.phone;

      if (Object.keys(profileUpdates).length) {
        Object.assign(userProfile, profileUpdates);
        await userProfile.save();
      }
    }
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.UPDATE_STUDENT_WHITELIST,
    targetEntity: AUDIT_TARGETS.STUDENT_WHITELIST,
    targetId: record._id,
    newValues: {
      email: record.email,
      studentId: record.studentId,
      fullName: record.fullName,
      className: record.className,
      faculty: record.faculty,
    },
    req,
  });

  return record;
};

/** Xóa sinh viên khỏi danh sách trắng; chặn nếu là OWNER của dự án đang hoạt động */
const removeStudentWhitelist = async (studentWhitelistId, { actor, req } = {}) => {
  const record = await StudentWhitelist.findById(studentWhitelistId);
  if (!record) {
    throw ApiError.notFound('Không tìm thấy bản ghi trong danh sách trắng sinh viên', 'STUDENT_WHITELIST_NOT_FOUND');
  }

  const user = await User.findOne({ email: record.email }).lean();
  if (user) {
    const activeProjects = await Project.find({
      status: { $nin: FINISHED_PROJECT_STATUSES },
    }).select('_id ownerId').lean();
    const activeProjectIds = activeProjects.map((p) => p._id);
    const isOwner = activeProjects.some((p) => String(p.ownerId) === String(user._id));
    let isMemberOwner = false;
    if (activeProjectIds.length) {
      const memberOwnerProjectIds = await ProjectMember.distinct('projectId', {
        projectId: { $in: activeProjectIds },
        userId: user._id,
        role: 'OWNER',
        status: 'ACCEPTED',
      });
      isMemberOwner = memberOwnerProjectIds.length > 0;
    }
    if (isOwner || isMemberOwner) {
      throw ApiError.conflict(
        'Không thể xóa: sinh viên này đang là Trưởng nhóm của ít nhất một dự án đang hoạt động. Vui lòng chuyển quyền Trưởng nhóm hoặc chờ dự án kết thúc.',
        'CANNOT_DELETE_OWNER_OF_ACTIVE_PROJECT',
      );
    }
  }

  await StudentWhitelist.findByIdAndDelete(studentWhitelistId);

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.DELETE_STUDENT_WHITELIST,
    targetEntity: AUDIT_TARGETS.STUDENT_WHITELIST,
    targetId: record._id,
    oldValues: { email: record.email, studentId: record.studentId, fullName: record.fullName },
    req,
  });

  return record;
};

/** Import danh sách trắng sinh viên từ rows đã parse của Excel/CSV */
const importStudentWhitelistFromRows = async (rows, { actor, req } = {}) => {
  const normalizedRows = rows.map((row) => ({
    email: normalizeEmail(row.email ?? row['Email'] ?? row['email'] ?? ''),
    studentId: String(row.studentId ?? row['MSSV'] ?? row['mã số sinh viên'] ?? row['Mã số sinh viên'] ?? '').trim(),
    fullName: String(row.fullName ?? row['Họ tên'] ?? row['họ tên'] ?? row['Họ và tên'] ?? '').trim(),
    className: String(row.className ?? row['Lớp'] ?? row['lop'] ?? row['Lớp sinh hoạt'] ?? '').trim(),
    faculty: String(row.faculty ?? row['Khoa'] ?? row['khoa'] ?? row['Đơn vị'] ?? '').trim(),
    phone: String(row.phone ?? row['SĐT'] ?? row['sdt'] ?? row['Số điện thoại'] ?? '').trim(),
    advisorEmail: normalizeEmail(row.advisorEmail ?? row['Email CVHT'] ?? row['email cvht'] ?? ''),
  }));

  const validRows = normalizedRows.filter((r) => r.email && r.studentId && r.fullName);

  if (!validRows.length) {
    throw ApiError.badRequest('File không chứa dữ liệu hợp lệ (thiếu Email / Mã số sinh viên / Họ tên)', 'INVALID_IMPORT_DATA');
  }

  const results = { imported: 0, skipped: 0, errors: [] };

  for (const row of validRows) {
    try {
      await StudentWhitelist.findOneAndUpdate(
        { email: row.email },
        { $setOnInsert: { ...row, isImported: true, importedAt: new Date(), importedBy: actor ? actor._id : null } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      results.imported += 1;
    } catch (error) {
      results.skipped += 1;
      results.errors.push({ email: row.email, reason: error.message });
    }
  }

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.IMPORT_STUDENT_WHITELIST,
    targetEntity: AUDIT_TARGETS.STUDENT_WHITELIST,
    targetId: null,
    newValues: { imported: results.imported, skipped: results.skipped, totalRows: validRows.length },
    req,
  });

  return results;
};

module.exports = {
  findStudentByEmail,
  assertStudentInWhitelist,
  markActivated,
  getStudentWhitelist,
  createStudentWhitelist,
  updateStudentWhitelist,
  removeStudentWhitelist,
  importStudentWhitelistFromRows,
};
