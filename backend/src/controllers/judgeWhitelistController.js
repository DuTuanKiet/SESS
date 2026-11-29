const judgeWhitelistService = require('../services/judgeWhitelistService');
const { z } = require('zod');
const { buildImportTemplate, readRowsFromBuffer, validateRows, pickField, cleanCell } = require('../utils/ctutExcelImporter');
const ApiError = require('../utils/apiError');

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

/** GET /admin/judge-whitelist/import-template - tải biểu mẫu Excel nhập danh sách trắng BGK */
const downloadJudgeWhitelistImportTemplate = async (req, res, next) => {
  try {
    const { workbook, filename } = await buildImportTemplate({
      filename: 'Mau_nhap_danh_sach_trang_giam_khao.xlsx',
      title: 'BIỂU MẪU NHẬP DANH SÁCH TRẮNG BAN GIÁM KHẢO',
      columns: [
        { label: 'Họ tên', required: true, width: 24 },
        { label: 'Email', required: true, width: 30 },
        { label: 'Mã số cán bộ', required: true, width: 18 },
        { label: 'Đơn vị công tác', width: 24 },
        { label: 'Chuyên môn', width: 24 },
        { label: 'SĐT', width: 16 },
      ],
      samples: [
        ['PGS.TS Nguyễn Văn A', 'giamkhao1@ctuet.edu.vn', 'BGK001', 'Trường ĐH Kỹ thuật - CN Cần Thơ', 'Khoa học máy tính', '0912345678'],
        ['TS Trần Thị B', 'giamkhao2@ctuet.edu.vn', 'BGK002', 'Trường ĐH Kỹ thuật - CN Cần Thơ', 'Công nghệ thông tin', '0912345679'],
      ],
      guideLines: [
        '1. Các cột bắt buộc (*): Họ tên, Email, Mã số cán bộ.',
        '2. Email phải đúng định dạng email hợp lệ.',
        '3. Mã số cán bộ không được trùng nhau trong file và không được trùng với dữ liệu đã có trong hệ thống.',
        '3. Cột "Đơn vị công tác" và "Chuyên môn" tùy chọn.',
        '4. Mỗi dòng là một bản ghi; không để trống dòng giữa chừng.',
      ],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
};

/** POST /admin/judge-whitelist/import/preview - xem trước kết quả import danh sách trắng BGK */
const previewJudgeWhitelistImport = async (req, res) => {
  const rows = req.body?.rows;
  if (!Array.isArray(rows)) {
    throw ApiError.badRequest('Thiếu danh sách rows cần xem trước.', 'MISSING_ROWS');
  }

  const fieldMap = {
    fullName: ['Họ tên', 'ho ten', 'FullName', 'fullname'],
    email: ['Email', 'email'],
    staffCode: ['Mã số cán bộ', 'ma so can bo', 'StaffCode', 'staffcode', 'Mã cán bộ', 'ma can bo'],
    phone: ['SĐT', 'sdt', 'Số điện thoại', 'so dien thoai'],
    faculty: ['Đơn vị công tác', 'don vi cong tac', 'Khoa', 'khoa', 'Chuyên môn', 'chuyen mon', 'Faculty', 'faculty'],
  };

  const validateRow = (data, rowNumber) => {
    const errors = [];
    if (!data.fullName) errors.push('Thiếu Họ tên');
    if (!data.email) {
      errors.push('Thiếu Email');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Email không đúng định dạng');
    }
    if (!data.staffCode) errors.push('Thiếu Mã số cán bộ');
    return errors;
  };

  const validated = validateRows(rows.map((r, i) => ({ __rowNumber: i + 2, ...r })), fieldMap, validateRow);
  const validCount = validated.filter((v) => v.valid).length;
  const invalidCount = validated.length - validCount;

  // Check for duplicates within the file
  const seenEmails = new Set();
  const seenStaffCodes = new Set();
  validated.forEach((v) => {
    if (v.valid) {
      const email = v.data.email?.toLowerCase();
      const staffCode = v.data.staffCode?.toUpperCase();
      if (seenEmails.has(email)) {
        v.valid = false;
        v.errors.push('Email trùng lặp trong file');
      } else {
        seenEmails.add(email);
      }
      if (seenStaffCodes.has(staffCode)) {
        v.valid = false;
        v.errors.push('Mã số cán bộ trùng lặp trong file');
      } else {
        seenStaffCodes.add(staffCode);
      }
    }
  });

  res.status(200).json({
    success: true,
    message: `Xem trước: ${validCount} hợp lệ, ${invalidCount} cần bỏ qua.`,
    data: {
      rows: validated,
      summary: { total: validated.length, valid: validCount, invalid: invalidCount },
    },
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
  downloadJudgeWhitelistImportTemplate,
  previewJudgeWhitelistImport,
};
