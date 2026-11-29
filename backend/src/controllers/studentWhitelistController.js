const whitelistService = require('../services/whitelistService');
const ApiError = require('../utils/apiError');
const { buildImportTemplate, readRowsFromBuffer, validateRows, pickField, cleanCell } = require('../utils/ctutExcelImporter');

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

/** GET /admin/student-whitelist/import-template - tải biểu mẫu Excel nhập danh sách trắng sinh viên */
const downloadStudentWhitelistImportTemplate = async (req, res, next) => {
  try {
    const { workbook, filename } = await buildImportTemplate({
      filename: 'Mau_nhap_danh_sach_trang_sinh_vien.xlsx',
      title: 'BIỂU MẪU NHẬP DANH SÁCH TRẮNG SINH VIÊN',
      columns: [
        { label: 'MSSV', required: true, width: 16 },
        { label: 'Họ tên', required: true, width: 24 },
        { label: 'Email', required: true, width: 30 },
        { label: 'Lớp', width: 14 },
        { label: 'Khoa', width: 24 },
        { label: 'SĐT', width: 16 },
        { label: 'Email CVHT', width: 30 },
      ],
      samples: [
        ['3120000001', 'Nguyễn Văn A', 'sv1@student.ctuet.edu.vn', 'CNTT1', 'Công nghệ thông tin', '0912345678', 'gv1@ctuet.edu.vn'],
        ['3120000002', 'Trần Thị B', 'sv2@student.ctuet.edu.vn', 'CNTT2', 'Công nghệ thông tin', '0912345679', 'gv2@ctuet.edu.vn'],
      ],
      guideLines: [
        '1. Các cột bắt buộc (*): MSSV, Họ tên, Email.',
        '2. Email sinh viên phải đúng định dạng @student.ctuet.edu.vn.',
        '3. MSSV không được trùng nhau trong file và không được trùng với dữ liệu đã có trong hệ thống.',
        '4. Cột "Email CVHT" là email của giảng viên cố vấn học tập (tùy chọn).',
        '5. Mỗi dòng là một bản ghi; không để trống dòng giữa chừng.',
      ],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
};

/** POST /admin/student-whitelist/import/preview - xem trước kết quả import danh sách trắng sinh viên */
const previewStudentWhitelistImport = async (req, res) => {
  const rows = req.body?.rows;
  if (!Array.isArray(rows)) {
    throw ApiError.badRequest('Thiếu danh sách rows cần xem trước.', 'MISSING_ROWS');
  }

  const fieldMap = {
    email: ['Email', 'email'],
    studentId: ['MSSV', 'mssv', 'Mã số sinh viên', 'ma so sinh vien'],
    fullName: ['Họ tên', 'ho ten', 'Họ và tên', 'ho va ten'],
    className: ['Lớp', 'lop', 'Lớp sinh hoạt', 'lop sinh hoat'],
    faculty: ['Khoa', 'khoa', 'Đơn vị', 'don vi'],
    phone: ['SĐT', 'sdt', 'Số điện thoại', 'so dien thoai'],
    advisorEmail: ['Email CVHT', 'email cvht', 'Email cố vấn', 'email co van'],
  };

  const validateRow = (data, rowNumber) => {
    const errors = [];
    if (!data.studentId) errors.push('Thiếu MSSV');
    if (!data.fullName) errors.push('Thiếu Họ tên');
    if (!data.email) {
      errors.push('Thiếu Email');
    } else if (!/^[^\s@]+@student\.ctuet\.edu\.vn$/i.test(data.email)) {
      errors.push('Email phải đúng định dạng @student.ctuet.edu.vn');
    }
    return errors;
  };

  const validated = validateRows(rows.map((r, i) => ({ __rowNumber: i + 2, ...r })), fieldMap, validateRow);
  const validCount = validated.filter((v) => v.valid).length;
  const invalidCount = validated.length - validCount;

  // Check for duplicates within the file
  const seenEmails = new Set();
  const seenStudentIds = new Set();
  validated.forEach((v) => {
    if (v.valid) {
      const email = v.data.email?.toLowerCase();
      const studentId = v.data.studentId?.toUpperCase();
      if (seenEmails.has(email)) {
        v.valid = false;
        v.errors.push('Email trùng lặp trong file');
      } else {
        seenEmails.add(email);
      }
      if (seenStudentIds.has(studentId)) {
        v.valid = false;
        v.errors.push('MSSV trùng lặp trong file');
      } else {
        seenStudentIds.add(studentId);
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
  downloadStudentWhitelistImportTemplate,
  previewStudentWhitelistImport,
};
