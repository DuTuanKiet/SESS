const judgeWhitelistService = require('../services/judgeWhitelistService');
const { z } = require('zod');

/** Schema params ID whitelist */
const judgeWhitelistIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId.' }),
});

/** Schema query danh sách whitelist */
const getJudgeWhitelistQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).refine((v) => v >= 1, 'page >= 1.'),
  limit: z.string().optional().default('20').transform(Number).refine((v) => v >= 1 && v <= 100, 'limit 1-100.'),
  keyword: z.string().optional(),
  faculty: z.string().optional(),
});

/** Schema body thêm mới whitelist BGK */
const createJudgeWhitelistBodySchema = z.object({
  fullName: z.string().trim().min(1, 'Họ tên giám khảo là bắt buộc.').max(100),
  staffCode: z.string().trim().min(1, 'Mã số cán bộ là bắt buộc.').max(50),
  email: z.string().trim().email('Email không hợp lệ.'),
  phone: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
}).strict();

/** Schema body cập nhật whitelist BGK */
const updateJudgeWhitelistBodySchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  staffCode: z.string().trim().min(1).max(50).optional(),
  email: z.string().trim().email('Email không hợp lệ.').optional(),
  phone: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
}).strict();

/** GET /admin/judge-whitelist - danh sách whitelist Ban Giám khảo (chỉ Admin) */
const getJudgeWhitelist = async (req, res) => {
  const { page, limit, keyword, faculty } = req.query;
  const data = await judgeWhitelistService.getJudgeWhitelist({ page, limit, keyword, faculty });
  res.status(200).json({
    success: true,
    message: 'Lấy danh sách whitelist Ban Giám khảo thành công.',
    data,
  });
};

/** POST /admin/judge-whitelist - thêm lẻ 1 giám khảo vào whitelist (chỉ Admin) */
const createJudgeWhitelist = async (req, res) => {
  const record = await judgeWhitelistService.createJudgeWhitelist(req.body, { actor: req.user, req });
  res.status(201).json({
    success: true,
    message: 'Đã thêm giám khảo vào danh sách trắng.',
    data: record,
  });
};

/** PATCH /admin/judge-whitelist/:id - cập nhật thông tin giám khảo (chỉ Admin) */
const updateJudgeWhitelist = async (req, res) => {
  const record = await judgeWhitelistService.updateJudgeWhitelist(req.params.id, req.body, { actor: req.user, req });
  res.status(200).json({
    success: true,
    message: 'Đã cập nhật bản ghi whitelist Ban Giám khảo.',
    data: record,
  });
};

/** POST /admin/judge-whitelist/import - import Excel whitelist BGK (chỉ Admin) */
const importJudgeWhitelistExcel = async (req, res) => {
  if (!req.file) {
    throw new (require('../utils/apiError').default || require('../utils/apiError'))(400, 'Thiếu file Excel', 'MISSING_EXCEL_FILE');
  }

  const XLSX = require('xlsx');
  const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  const result = await judgeWhitelistService.importJudgeWhitelistFromRows(rows, { actor: req.user, req });

  res.status(201).json({
    success: true,
    message: `Import thành công ${result.imported} bản ghi${result.skipped ? `, bỏ qua ${result.skipped}` : ''}.`,
    data: result,
  });
};

/** DELETE /admin/judge-whitelist/:id - xóa bản ghi whitelist (chỉ Admin) */
const removeJudgeWhitelist = async (req, res) => {
  await judgeWhitelistService.removeJudgeWhitelist(req.params.id, { actor: req.user, req });
  res.status(200).json({
    success: true,
    message: 'Đã xoá bản ghi whitelist Ban Giám khảo.',
  });
};

module.exports = {
  getJudgeWhitelist,
  createJudgeWhitelist,
  updateJudgeWhitelist,
  importJudgeWhitelistExcel,
  removeJudgeWhitelist,
  judgeWhitelistIdParamsSchema,
  getJudgeWhitelistQuerySchema,
  createJudgeWhitelistBodySchema,
  updateJudgeWhitelistBodySchema,
};
