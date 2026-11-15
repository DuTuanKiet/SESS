const whitelistService = require('../services/whitelistService');
const ApiError = require('../utils/apiError');

/** GET /admin/student-whitelist - danh sách trắng sinh viên (chỉ Admin) */
const getStudentWhitelist = async (req, res) => {
  const data = await whitelistService.getStudentWhitelist(req.query);
  res.status(200).json({
    success: true,
    message: 'Lấy danh sách trắng sinh viên thành công.',
    data,
  });
};

/** POST /admin/student-whitelist - thêm 1 sinh viên vào danh sách trắng (chỉ Admin) */
const createStudentWhitelist = async (req, res) => {
  const record = await whitelistService.createStudentWhitelist(req.body, { actor: req.user, req });
  res.status(201).json({
    success: true,
    message: 'Đã thêm sinh viên vào danh sách trắng.',
    data: record,
  });
};

/** PATCH /admin/student-whitelist/:id - cập nhật thông tin sinh viên (chỉ Admin) */
const updateStudentWhitelist = async (req, res) => {
  const record = await whitelistService.updateStudentWhitelist(req.params.id, req.body, { actor: req.user, req });
  res.status(200).json({
    success: true,
    message: 'Đã cập nhật bản ghi danh sách trắng sinh viên.',
    data: record,
  });
};

/** DELETE /admin/student-whitelist/:id - xóa khỏi danh sách trắng (chỉ Admin) */
const removeStudentWhitelist = async (req, res) => {
  await whitelistService.removeStudentWhitelist(req.params.id, { actor: req.user, req });
  res.status(200).json({
    success: true,
    message: 'Đã xóa bản ghi khỏi danh sách trắng sinh viên.',
  });
};

/** POST /admin/student-whitelist/import - import Excel/CSV danh sách sinh viên (chỉ Admin) */
const importStudentWhitelistExcel = async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('Thiếu file Excel/CSV', 'MISSING_EXCEL_FILE');
  }

  const XLSX = require('xlsx');
  const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  const result = await whitelistService.importStudentWhitelistFromRows(rows, { actor: req.user, req });

  res.status(201).json({
    success: true,
    message: `Import thành công ${result.imported} bản ghi${result.skipped ? `, bỏ qua ${result.skipped}` : ''}.`,
    data: result,
  });
};

module.exports = {
  getStudentWhitelist,
  createStudentWhitelist,
  updateStudentWhitelist,
  removeStudentWhitelist,
  importStudentWhitelistExcel,
};
