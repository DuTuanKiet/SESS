const userService = require('../services/userService');
const ApiError = require('../utils/apiError');
const { z } = require('zod');

const idParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId.' }),
});

/** GET /users/me - authenticate middleware đã nạp user mới nhất nên không query lại DB */
const getMyProfile = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Lấy thông tin cá nhân thành công.',
    data: { user: req.user },
  });
};

/** PATCH /admin/users/:id/status */
const updateUserStatus = async (req, res) => {
  const { user, changed } = await userService.updateStatus({
    targetUserId: req.params.id,
    status: req.body?.status,
    reason: req.body?.reason,
    force: req.body?.force,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: changed
      ? `Đã cập nhật trạng thái tài khoản thành ${user.status}.`
      : `Tài khoản đang ở trạng thái ${user.status}, không có thay đổi nào.`,
    data: { user },
  });
};

/** POST /admin/users - admin tạo tài khoản (không có API đăng ký tự do) */
const createUser = async (req, res) => {
  const { user, mentor } = await userService.createUser({ payload: req.body, actor: req.user, req });

  res.status(201).json({
    success: true,
    message: mentor
      ? `Đã tạo tài khoản ${user.email} (${user.role}) và khởi tạo hồ sơ Mentor.`
      : `Đã tạo tài khoản ${user.email} (${user.role}).`,
    data: { user, mentorProfileReady: Boolean(mentor) },
  });
};

/** PATCH /admin/users/:id/role - đổi vai trò; chuyển sang MENTOR sẽ tự tạo hồ sơ Mentor */
const updateUserRole = async (req, res) => {
  const { user, mentor, changed } = await userService.updateRole({
    targetUserId: req.params.id,
    role: req.body?.role,
    reason: req.body?.reason,
    force: req.body?.force,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: changed
      ? `Đã đổi vai trò tài khoản thành ${user.role}.${mentor ? ' Hồ sơ Mentor đã được khởi tạo.' : ''}`
      : `Tài khoản đã ở vai trò ${user.role}, không có thay đổi nào.`,
    data: { user, mentorProfileReady: Boolean(mentor) },
  });
};

/** GET /admin/users/:id - xem chi tiết hồ sơ, trạng thái whitelist, công việc liên quan */
const getUserDetail = async (req, res) => {
  idParamsSchema.parse(req.params);
  const data = await userService.getUserDetail(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Lấy chi tiết tài khoản thành công.',
    data,
  });
};

/** POST /admin/users/:id/reset-password - admin đặt lại mật khẩu hoặc gửi mail reset */
const resetUserPassword = async (req, res) => {
  idParamsSchema.parse(req.params);
  const { user, resetLink } = await userService.resetUserPassword({
    targetUserId: req.params.id,
    newPassword: req.body?.newPassword,
    mustChangePassword: req.body?.mustChangePassword,
    sendEmail: req.body?.sendEmail,
    reason: req.body?.reason,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: resetLink
      ? 'Đã gửi liên kết đặt lại mật khẩu qua email và thu hồi toàn bộ phiên đăng nhập.'
      : 'Đã đặt lại mật khẩu và thu hồi toàn bộ phiên đăng nhập.',
    data: { user },
  });
};

/** PUT /users/profile/me - cập nhật thông tin bổ trợ của hồ sơ (FR02) */
const updateMyProfileDetail = async (req, res) => {
  const data = await userService.updateMyProfileDetail(req.user, req.body);
  res.status(200).json({ success: true, message: 'Cập nhật hồ sơ cá nhân thành công.', data });
};

/** POST /users/accept-nda - chấp nhận Cam kết Bảo mật Thông tin (Digital NDA) cho tài khoản BGK */
const acceptNda = async (req, res) => {
  const { version } = req.body || {};
  const user = await userService.acceptNda(req.user, version);
  res.status(200).json({
    success: true,
    message: 'Bạn đã đồng ý Cam kết Bảo mật Thông tin (NDA).',
    data: { ndaAccepted: user.ndaAccepted, ndaAcceptedAt: user.ndaAcceptedAt, ndaVersion: user.ndaVersion },
  });
};

/** GET /users/profile/me - hồ sơ cá nhân đầy đủ (FR02) */
const getMyProfileDetail = async (req, res) => {
  const data = await userService.getMyProfileDetail(req.user);
  res.status(200).json({ success: true, message: 'Lấy hồ sơ cá nhân thành công.', data });
};

/** PATCH /admin/users/:id - cập nhật thông tin tài khoản (fullName, studentId, className, faculty, phoneNumber, advisorEmail) */
const updateUser = async (req, res) => {
  idParamsSchema.parse(req.params);
  const { user, synced } = await userService.updateUserProfile({
    targetUserId: req.params.id,
    payload: req.body,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: `Đã cập nhật thông tin tài khoản${synced ? ' và đồng bộ sang Danh sách trắng & Hồ sơ' : ''}.`,
    data: { user, synced },
  });
};

function readUserImportRows(req) {
  if (req.file) {
    const XLSX = require('xlsx');
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', raw: true });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) throw ApiError.badRequest('Tệp không có trang dữ liệu.', 'MISSING_EXCEL_FILE');
    const hasTitle = worksheet['!merges']?.some(({ s, e }) => s.r === 0 && s.c === 0 && e.r === 0 && e.c > 0);
    return XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false, range: hasTitle ? 1 : 0 })
      .map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.replace(/\s*\(\*\)$/, ''), value])));
  }
  const rows = req.body?.rows || req.body?.users;
  if (Array.isArray(rows)) return rows;
  throw ApiError.badRequest('Thiếu file Excel/CSV hoặc danh sách rows', 'MISSING_EXCEL_FILE');
}

/** POST /admin/users/import - import tài khoản hàng loạt từ Excel/CSV (chỉ Admin) */
const importUsersExcel = async (req, res) => {
  const rows = readUserImportRows(req);

  const parseJsonField = (value) => {
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'object') return value;
    try {
      return JSON.parse(String(value));
    } catch {
      return String(value);
    }
  };

  const selectedExtraKeys = Array.isArray(parseJsonField(req.body?.selectedExtraKeys))
    ? parseJsonField(req.body.selectedExtraKeys)
    : [];
  const customLabels =
    typeof parseJsonField(req.body?.customLabels) === 'object' && parseJsonField(req.body.customLabels) !== null
      ? parseJsonField(req.body.customLabels)
      : {};

  const result = await userService.importUsersFromRows(rows, {
    actor: req.user,
    req,
    selectedExtraKeys,
    customLabels,
  });

  res.status(201).json({
    success: true,
    message: `Import thành công ${result.createdCount}/${result.totalRows} tài khoản${
      result.skippedCount ? `, bỏ qua ${result.skippedCount}` : ''
    }${result.extraFields?.length ? ` (phát hiện ${result.extraFields.length} cột bổ sung)` : ''}.`,
    data: {
      ...result,
      extraFields: result.extraFields,
      coreFields: result.coreFields,
    },
  });
};

/** POST /admin/users/import/preview - xem trước kết quả import (không ghi DB) */
const previewUsersImport = async (req, res) => {
  const rows = readUserImportRows(req);
  const result = await userService.importUsersFromRows(rows, { actor: req.user, req, dryRun: true });
  res.status(200).json({
    success: true,
    message: `Xem trước: ${result.createdCount} hợp lệ, ${result.skippedCount} cần bỏ qua.`,
    data: result,
  });
};

/** GET /admin/users/import-template - tải biểu mẫu Excel (.xlsx) nhập tài khoản theo loại */
const downloadUsersImportTemplate = async (req, res, next) => {
  try {
    const importer = require('../utils/ctutExcelImporter');
    const type = String(req.query?.type || req.query?.role || 'ALL_USERS').toUpperCase();
    const roleMap = {
      ALL_USERS: { sampleRole: 'STUDENT', label: 'TẤT CẢ TÀI KHOẢN' },
      STUDENT: { sampleRole: 'STUDENT', label: 'SINH VIÊN' },
      MENTOR: { sampleRole: 'MENTOR', label: 'GIẢNG VIÊN CỐ VẤN' },
      JUDGE: { sampleRole: 'JUDGE', label: 'BAN GIÁM KHẢO' },
    };
    const cfg = roleMap[type] || roleMap.ALL_USERS;
    const samples = [
      ['sv1@student.ctuet.edu.vn', 'MatKhau@123', cfg.sampleRole, 'Nguyễn Văn A', '3120000001', 'Công nghệ thông tin', 'CNTT1'],
      ['gv1@ctuet.edu.vn', 'MatKhau@123', cfg.sampleRole === 'STUDENT' ? 'MENTOR' : cfg.sampleRole, 'Trần Thị B', '', 'Công nghệ thông tin', ''],
    ];
    const { workbook, filename } = await importer.buildImportTemplate({
      filename: `Mau_nhap_tai_khoan_${type}.xlsx`,
      title: `BIỂU MẪU NHẬP TÀI KHOẢN - ${cfg.label}`,
      columns: [
        { label: 'Email', required: true, width: 30 },
        { label: 'Mật khẩu', width: 16 },
        { label: 'Vai trò', required: true, width: 14 },
        { label: 'Họ tên', width: 24 },
        { label: 'MSSV', width: 16 },
        { label: 'Khoa', width: 24 },
        { label: 'Lớp', width: 14 },
      ],
      samples,
      guideLines: [
        '1. Cột Email và Vai trò là bắt buộc (*).',
        '2. Vai trò hợp lệ: STUDENT, MENTOR, JUDGE (hoặc tiếng Việt: Sinh viên, Giảng viên, Giám khảo).',
        '3. Nếu bỏ trống Mật khẩu, hệ thống tự sinh mật khẩu tạm và gửi email.',
        '4. Mỗi email chỉ xuất hiện 1 lần; hệ thống kiểm tra trùng trước khi lưu.',
      ],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
};

module.exports = {
  getMyProfile,
  updateUserStatus,
  createUser,
  updateUserRole,
  getUserDetail,
  resetUserPassword,
  getMyProfileDetail,
  updateMyProfileDetail,
  acceptNda,
  importUsersExcel,
  previewUsersImport,
  downloadUsersImportTemplate,
  updateUser,
};
