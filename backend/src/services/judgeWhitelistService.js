const JudgeWhitelist = require('../models/JudgeWhitelist');
const User = require('../models/User');
const HumanEvaluation = require('../models/HumanEvaluation');
const ApiError = require('../utils/apiError');
const { normalizeEmail } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_TARGETS } = require('../utils/constants');

/** Tìm thông tin giám khảo trong danh sách trắng (null nếu không tồn tại) */
const findJudgeByEmail = (email) =>
  JudgeWhitelist.findOne({ email: normalizeEmail(email) });

const findJudgeByStaffCode = (staffCode) =>
  JudgeWhitelist.findOne({ staffCode: String(staffCode ?? '').trim().toUpperCase() });

/**
 * BẮT BUỘC: email phải có trong danh sách trắng Ban Giám khảo
 * mới được phép giám sát/ chấm thi.
 * Fail fast: chặn ngay với 403 nếu không có trong whitelist.
 */
const assertJudgeInWhitelist = async (email) => {
  const normalized = normalizeEmail(email);
  const judge = await findJudgeByEmail(normalized);

  if (!judge) {
    throw ApiError.forbidden(
      'Email của bạn không có trong danh sách trắng Ban Giám khảo. Vui lòng liên hệ phòng Đào tạo để được bổ sung.',
      'JUDGE_NOT_IN_WHITELIST',
    );
  }

  return judge;
};

/** Kiểm tra xem email đã có trong whitelist hay chưa (không ném lỗi) */
const isJudgeInWhitelist = async (email) => {
  const judge = await findJudgeByEmail(email);
  return Boolean(judge);
};

/** Danh sách whitelist BGK (phân trang) */
const getJudgeWhitelist = async ({ page = 1, limit = 20, keyword, faculty } = {}) => {
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;
  const escapeRegex = (v) => String(v).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const query = {};
  if (keyword) {
    const re = new RegExp(escapeRegex(keyword), 'i');
    query.$or = [{ fullName: re }, { email: re }, { staffCode: re }];
  }
  if (faculty) {
    query.faculty = new RegExp(escapeRegex(faculty), 'i');
  }

  const [records, total] = await Promise.all([
    JudgeWhitelist.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    JudgeWhitelist.countDocuments(query),
  ]);

  return {
    records,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalRecords: total,
    },
  };
};

/** Import danh sách BGK từ dữ liệu Excel đã parse (array of rows) */
const importJudgeWhitelistFromRows = async (rows, { actor, req } = {}) => {
  const normalizedRows = rows.map((row) => ({
    fullName: String(row.fullName ?? row['Họ tên'] ?? row['họ tên'] ?? '').trim(),
    staffCode: String(row.staffCode ?? row['Mã số cán bộ'] ?? row['mã số cán bộ'] ?? '').trim().toUpperCase(),
    email: String(row.email ?? row['Email'] ?? row['email'] ?? '').trim().toLowerCase(),
    phone: String(row.phone ?? row['SĐT'] ?? row['sđt'] ?? row['Số điện thoại'] ?? '').trim(),
    faculty: String(row.faculty ?? row['Khoa'] ?? row['khoa'] ?? row['Đơn vị'] ?? '').trim(),
    isImported: true,
    importedAt: new Date(),
    importedBy: actor ? actor._id : null,
  }));

  // Loại bỏ dòng trống
  const validRows = normalizedRows.filter(
    (r) => r.fullName && r.staffCode && r.email,
  );

  if (!validRows.length) {
    throw ApiError.badRequest('File Excel không chứa dữ liệu hợp lệ (thiếu Họ tên / Mã số cán bộ / Email)', 'INVALID_EXCEL_DATA');
  }

  const results = { imported: 0, skipped: 0, errors: [] };

  for (const row of validRows) {
    try {
      await JudgeWhitelist.findOneAndUpdate(
        { email: row.email },
        { $setOnInsert: row },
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
    action: AUDIT_ACTIONS.IMPORT_JUDGE_WHITELIST,
    targetEntity: AUDIT_TARGETS.JUDGE_WHITELIST,
    targetId: null,
    newValues: { imported: results.imported, skipped: results.skipped, totalRows: validRows.length },
    req,
  });

  return results;
};

/** Thêm 1 giám khảo vào danh sách trắng */
const createJudgeWhitelist = async (payload, { actor, req } = {}) => {
  const normalizedEmail = normalizeEmail(payload.email);
  const staffCode = String(payload.staffCode ?? '').trim().toUpperCase();

  const existingEmail = await JudgeWhitelist.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw ApiError.conflict('Email đã có trong danh sách trắng giám khảo', 'JUDGE_WHITELIST_EMAIL_EXISTS');
  }
  const existingStaff = await JudgeWhitelist.findOne({ staffCode });
  if (existingStaff) {
    throw ApiError.conflict('Mã số cán bộ đã có trong danh sách trắng giám khảo', 'JUDGE_WHITELIST_STAFF_CODE_EXISTS');
  }

  const record = await JudgeWhitelist.create({
    fullName: String(payload.fullName ?? '').trim(),
    staffCode,
    email: normalizedEmail,
    phone: String(payload.phone ?? '').trim(),
    faculty: String(payload.faculty ?? '').trim(),
  });

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_JUDGE_WHITELIST,
    targetEntity: AUDIT_TARGETS.JUDGE_WHITELIST,
    targetId: record._id,
    newValues: {
      fullName: record.fullName,
      staffCode: record.staffCode,
      email: record.email,
      phone: record.phone,
      faculty: record.faculty,
    },
    req,
  });

  return record;
};

/** Cập nhật thông tin 1 giám khảo trong danh sách trắng */
const updateJudgeWhitelist = async (judgeWhitelistId, payload, { actor, req } = {}) => {
  const record = await JudgeWhitelist.findById(judgeWhitelistId);
  if (!record) {
    throw ApiError.notFound('Không tìm thấy bản ghi whitelist giám khảo', 'JUDGE_WHITELIST_NOT_FOUND');
  }

  if (payload.email !== undefined) {
    const normalizedEmail = normalizeEmail(payload.email);
    const existing = await JudgeWhitelist.findOne({ email: normalizedEmail, _id: { $ne: record._id } });
    if (existing) {
      throw ApiError.conflict('Email đã được dùng bởi bản ghi khác', 'JUDGE_WHITELIST_EMAIL_EXISTS');
    }
    record.email = normalizedEmail;
  }
  if (payload.staffCode !== undefined) {
    const staffCode = String(payload.staffCode).trim().toUpperCase();
    const existing = await JudgeWhitelist.findOne({ staffCode, _id: { $ne: record._id } });
    if (existing) {
      throw ApiError.conflict('Mã số cán bộ đã được dùng bởi bản ghi khác', 'JUDGE_WHITELIST_STAFF_CODE_EXISTS');
    }
    record.staffCode = staffCode;
  }
  if (payload.fullName !== undefined) record.fullName = String(payload.fullName).trim();
  if (payload.phone !== undefined) record.phone = String(payload.phone).trim();
  if (payload.faculty !== undefined) record.faculty = String(payload.faculty).trim();

  await record.save();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.UPDATE_JUDGE_WHITELIST,
    targetEntity: AUDIT_TARGETS.JUDGE_WHITELIST,
    targetId: record._id,
    newValues: {
      fullName: record.fullName,
      staffCode: record.staffCode,
      email: record.email,
      phone: record.phone,
      faculty: record.faculty,
    },
    req,
  });

  return record;
};

/** Xóa 1 bản ghi whitelist BGK; chặn nếu người dùng tương ứng đang có phiếu chấm DRAFT */
const removeJudgeWhitelist = async (judgeWhitelistId, { actor, req } = {}) => {
  const record = await JudgeWhitelist.findById(judgeWhitelistId);
  if (!record) {
    throw ApiError.notFound('Không tìm thấy bản ghi whitelist giám khảo', 'JUDGE_WHITELIST_NOT_FOUND');
  }

  const user = await User.findOne({ email: record.email }).lean();
  if (user) {
    const draftCount = await HumanEvaluation.countDocuments({
      evaluatorId: user._id,
      status: 'DRAFT',
    });
    if (draftCount > 0) {
      throw ApiError.conflict(
        `Không thể xóa: người này đang có ${draftCount} phiếu chấm đang ở trạng thái DRAFT. Vui lòng điều chuyển hoặc hoàn thành phiếu chấm trước khi xóa whitelist.`,
        'JUDGE_HAS_DRAFT_EVALUATION',
        { draftCount },
      );
    }
  }

  await JudgeWhitelist.findByIdAndDelete(judgeWhitelistId);

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.DELETE_JUDGE_WHITELIST,
    targetEntity: AUDIT_TARGETS.JUDGE_WHITELIST,
    targetId: record._id,
    oldValues: { fullName: record.fullName, staffCode: record.staffCode, email: record.email },
    req,
  });

  return record;
};

/** Kiểm tra user có phải JUDGE và có trong whitelist không */
const assertUserEligibleAsJudge = async (user) => {
  if (!user) {
    throw ApiError.forbidden('Không tìm thấy tài khoản', 'USER_NOT_FOUND');
  }
  if (user.role !== 'judge' && user.systemRole !== 'judge') {
    return; // Không phải JUDGE thì không cần kiểm tra whitelist BGK
  }
  await assertJudgeInWhitelist(user.email);
  return user;
};

module.exports = {
  findJudgeByEmail,
  findJudgeByStaffCode,
  assertJudgeInWhitelist,
  isJudgeInWhitelist,
  getJudgeWhitelist,
  importJudgeWhitelistFromRows,
  createJudgeWhitelist,
  updateJudgeWhitelist,
  removeJudgeWhitelist,
  assertUserEligibleAsJudge,
};
