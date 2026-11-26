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
    password: req.body?.password,
    sendResetEmail: req.body?.sendResetEmail,
    reason: req.body?.reason,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: resetLink
      ? 'Đã gửi liên kết đặt lại mật khẩu qua email và thu hồi toàn bộ phiên đăng nhập.'
      : 'Đã đặt lại mật khẩu và thu hồi toàn bộ phiên đăng nhập.',
    data: { user, resetLink },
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

/** POST /admin/users/import - import tài khoản hàng loạt từ Excel/CSV (chỉ Admin) */
const importUsersExcel = async (req, res) => {
  let rows;
  if (req.file) {
    const XLSX = require('xlsx');
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  } else if (Array.isArray(req.body?.rows) || Array.isArray(req.body?.users)) {
    rows = req.body.rows || req.body.users;
  } else {
    throw ApiError.badRequest('Thiếu file Excel/CSV hoặc danh sách rows', 'MISSING_EXCEL_FILE');
  }

  const result = await userService.importUsersFromRows(rows, { actor: req.user, req });

  res.status(201).json({
    success: true,
    message: `Import thành công ${result.createdCount}/${result.totalRows} tài khoản${
      result.skippedCount ? `, bỏ qua ${result.skippedCount}` : ''
    }.`,
    data: result,
  });
};

/** POST /admin/users/import/preview - xem trước kết quả import (không ghi DB) */
const previewUsersImport = async (req, res) => {
  const rows = req.body?.rows || req.body?.users;
  if (!Array.isArray(rows)) {
    throw ApiError.badRequest('Thiếu danh sách rows cần xem trước.', 'MISSING_ROWS');
  }
  const result = await userService.importUsersFromRows(rows, { actor: req.user, req, dryRun: true });
  res.status(200).json({
    success: true,
    message: `Xem trước: ${result.createdCount} hợp lệ, ${result.skippedCount} cần bỏ qua.`,
    data: result,
  });
};

/** GET /admin/users/import-template - tải file CSV mẫu nhập tài khoản */
const downloadUsersImportTemplate = async (_req, res) => {
  const header = ['email', 'password', 'role', 'fullName', 'studentId', 'faculty', 'className'];
  const sample = [
    ['sv1@student.ctuet.edu.vn', 'MatKhau@123', 'STUDENT', 'Nguyễn Văn A', '3120000001', 'Công nghệ thông tin', 'CNTT1'],
    ['gv1@ctuet.edu.vn', 'MatKhau@123', 'MENTOR', 'Trần Thị B', '', 'Công nghệ thông tin', ''],
  ];
  const csv = '\uFEFF' + [header.join(','), ...sample.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="mau-nhap-tai-khoan.csv"');
  res.status(200).send(csv);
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
};
