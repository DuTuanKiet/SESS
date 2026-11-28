/**
 * Module định dạng Excel dùng chung cho toàn bộ báo cáo xuất của Cổng Quản trị SESS-CTUT.
 *
 * Chuẩn báo cáo hành chính Trường ĐH Kỹ thuật - Công nghệ Cần Thơ:
 *  - Dòng 1: Quốc hiệu đơn vị (in đậm, Navy #0B2545).
 *  - Dòng 2: Tên báo cáo in hoa 14pt Navy.
 *  - Dòng 3: Thông tin phụ in nghiêng 10pt xám #475569 (ngày xuất · tổng số bản ghi).
 *  - Dòng 4: để trống tạo khoảng thở.
 *  - Dòng 5: Tiêu đề bảng nền Navy #0B2545, chữ trắng, đóng băng + autoFilter.
 *  - Dữ liệu: zebra striping, viền mảnh #CBD5E1, wrapText, căn lề theo loại cột.
 *  - Tự động căn độ rộng cột (8..48), khổ in A4 nằm ngang co vừa 1 trang.
 *
 * TUYỆT ĐỐI KHÔNG can thiệp logic nhập Excel (import) — chỉ định dạng file xuất.
 */
const ExcelJS = require('exceljs');

const FONT = 'Calibri';
const NAVY = '0B2545';
const INK = '0F172A';
const MUTED = '475569';
const ZEBRA = 'F8FAFC';
const BORDER = 'CBD5E1';
const HEADER_FG = 'FFFFFF';

const MIN_COL_WIDTH = 8;
const MAX_COL_WIDTH = 48;

// ================= Từ điển Việt hóa giá trị thô =================
const ROLE_LABELS = {
  STUDENT: 'Sinh viên',
  MENTOR: 'Cố vấn',
  LECTURER: 'Giảng viên',
  JUDGE: 'Giám khảo',
  ADMIN: 'Quản trị viên',
  GUEST: 'Khách',
};
const USER_STATUS_LABELS = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngưng hoạt động',
  PENDING: 'Chờ kích hoạt',
  SUSPENDED: 'Tạm khóa',
  LOCKED: 'Đã khóa',
};
const PROJECT_STATUS_LABELS = {
  DRAFT: 'Bản nháp',
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  IN_PROGRESS: 'Đang thực hiện',
  SUBMITTED: 'Đã nộp',
  UNDER_REVIEW: 'Đang thẩm định',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  ARCHIVED: 'Đã lưu trữ',
};
const SEVERITY_LABELS = {
  INFO: 'Thông tin',
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  CRITICAL: 'Nghiêm trọng',
};
const COMPETITION_STATUS_LABELS = {
  DRAFT: 'Bản nháp',
  UPCOMING: 'Sắp diễn ra',
  ONGOING: 'Đang diễn ra',
  ENDED: 'Đã kết thúc',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
  ARCHIVED: 'Đã lưu trữ',
};
const CONTACT_STATUS_LABELS = {
  NEW: 'Mới',
  IN_PROGRESS: 'Đang xử lý',
  RESOLVED: 'Đã xử lý',
  CLOSED: 'Đã đóng',
};
const APPEAL_STATUS_LABELS = {
  PENDING: 'Chờ xử lý',
  IN_PROGRESS: 'Đang xử lý',
  APPROVED: 'Chấp nhận',
  REJECTED: 'Từ chối',
  RESOLVED: 'Đã xử lý',
};

/** Việt hóa 1 giá trị theo từ điển; giữ nguyên nếu không tìm thấy. */
function localize(value, dict) {
  if (value === null || value === undefined) return '';
  if (!dict) return value;
  return dict[value] || dict[String(value).toUpperCase()] || value;
}

/** Xây dựng chuỗi phụ đề mô tả phạm vi lọc đang áp dụng. */
function buildFilterSubtitle(filters = {}, total = 0) {
  const parts = [];
  if (filters.role && filters.role !== 'ALL') parts.push(`Vai trò: ${localize(filters.role, ROLE_LABELS)}`);
  if (filters.faculty) parts.push(`Khoa: ${filters.faculty}`);
  if (filters.status && filters.status !== 'ALL') parts.push(`Trạng thái: ${localize(filters.status, USER_STATUS_LABELS) || localize(filters.status, PROJECT_STATUS_LABELS) || localize(filters.status, COMPETITION_STATUS_LABELS) || localize(filters.status, CONTACT_STATUS_LABELS) || localize(filters.status, APPEAL_STATUS_LABELS) || filters.status}`);
  if (filters.keyword || filters.search) parts.push(`Từ khóa: ${filters.keyword || filters.search}`);
  if (filters.competitionId) parts.push(`Cuộc thi: ${filters.competitionId}`);
  if (filters.category) parts.push(`Thể loại: ${filters.category}`);
  if (filters.level) parts.push(`Cấp độ: ${filters.level}`);
  if (filters.action) parts.push(`Hành động: ${filters.action}`);
  if (filters.severity) parts.push(`Mức độ: ${localize(filters.severity, SEVERITY_LABELS)}`);
  if (filters.dateFrom || filters.fromDate) parts.push(`Từ ngày: ${filters.dateFrom || filters.fromDate}`);
  if (filters.dateTo || filters.toDate) parts.push(`Đến ngày: ${filters.dateTo || filters.toDate}`);
  if (filters.type) parts.push(`Loại: ${filters.type}`);
  if (filters.campaignId) parts.push(`Chiến dịch: ${filters.campaignId}`);
  const scope = parts.length ? parts.join(' · ') : 'Toàn bộ danh sách';
  return `Phạm vi lọc: ${scope} · Tổng: ${total} bản ghi`;
}

/** Xây dựng tên file xuất Excel chuẩn ASCII không dấu, có ngữ cảnh + ngày xuất (YYYYMMDD). */
function buildExportFilename(prefix, suffix = '') {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const parts = ['SESS', prefix.toUpperCase()];
  if (suffix) parts.push(suffix.toUpperCase());
  parts.push(dateStr);
  return `${parts.join('_')}.xlsx`;
}

/** Loại bỏ dấu tiếng Việt để dùng trong header ASCII. */
function toAscii(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function thinBorder() {
  const side = { style: 'thin', color: { argb: BORDER } };
  return { top: side, bottom: side, left: side, right: side };
}

/** DD/MM/YYYY */
function fmtDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** DD/MM/YYYY HH:mm */
function fmtDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

function thinBorder() {
  const side = { style: 'thin', color: { argb: BORDER } };
  return { top: side, bottom: side, left: side, right: side };
}

function displayLength(value) {
  if (value === null || value === undefined) return 0;
  return String(value).split('\n').reduce((max, line) => Math.max(max, line.length), 0);
}

/**
 * Tính & áp độ rộng cột tự động theo nội dung dài nhất (chặn 8..48).
 */
function autoFitColumns(sheet, columns, rows) {
  columns.forEach((col, i) => {
    let max = displayLength(col.header);
    for (const row of rows) {
      const raw = col.map ? col.map(row[col.key]) : row[col.key];
      max = Math.max(max, displayLength(raw));
    }
    const width = Math.min(MAX_COL_WIDTH, Math.max(MIN_COL_WIDTH, max + 2));
    sheet.getColumn(i + 1).width = col.width
      ? Math.min(MAX_COL_WIDTH, Math.max(MIN_COL_WIDTH, Math.max(col.width, Math.min(width, col.width + 8))))
      : width;
  });
}

function estimateRowHeight(cells, columns) {
  let lines = 1;
  cells.forEach((val, i) => {
    const width = columns[i].width || 16;
    const len = displayLength(val);
    lines = Math.max(lines, Math.ceil(len / Math.max(width - 2, 4)));
  });
  return Math.max(18, lines * 14 + 4);
}

/**
 * Xây dựng workbook báo cáo chuẩn CTUT.
 *
 * @param {Object} opts
 * @param {string} opts.sheetName  Tên sheet.
 * @param {string} opts.title      Tên báo cáo (in hoa).
 * @param {string} [opts.subtitle] Phụ đề (mặc định tên trường).
 * @param {string} [opts.meta]     Dòng thông tin phụ; tự sinh nếu bỏ trống.
 * @param {Array<{header:string,key:string,align?:string,numFmt?:string,width?:number,map?:Function}>} opts.columns
 * @param {Array<Object>} opts.rows  Dữ liệu thô (theo key của cột).
 * @returns {ExcelJS.Workbook}
 */
function buildReportWorkbook({ sheetName = 'Báo cáo', title = '', meta, columns = [], rows = [] }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CTUT SESS';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 5 }],
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
      showGridLines: false,
    },
  });

  const totalCols = Math.max(columns.length, 1);

  // Dòng 1 — Quốc hiệu đơn vị
  sheet.mergeCells(1, 1, 1, totalCols);
  const r1 = sheet.getCell(1, 1);
  r1.value = 'TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ — HỆ THỐNG SESS-CTUT';
  r1.font = { name: FONT, size: 11, bold: true, color: { argb: NAVY } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 20;

  // Dòng 2 — Tên báo cáo
  sheet.mergeCells(2, 1, 2, totalCols);
  const r2 = sheet.getCell(2, 1);
  r2.value = String(title || '').toUpperCase();
  r2.font = { name: FONT, size: 14, bold: true, color: { argb: NAVY } };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 24;

  // Dòng 3 — Thông tin phụ
  sheet.mergeCells(3, 1, 3, totalCols);
  const r3 = sheet.getCell(3, 1);
  r3.value = meta || `Ngày xuất báo cáo: ${fmtDateTime(new Date())} · Tổng số bản ghi: ${rows.length}`;
  r3.font = { name: FONT, size: 10, italic: true, color: { argb: MUTED } };
  r3.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(3).height = 18;

  // Dòng 4 — khoảng thở
  sheet.getRow(4).height = 8;

  // Dòng 5 — Tiêu đề bảng
  const headerRow = sheet.getRow(5);
  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: FONT, size: 11, bold: true, color: { argb: HEADER_FG } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder();
  });
  headerRow.height = 28;

  // Dòng dữ liệu
  rows.forEach((row, rIdx) => {
    const xlRow = sheet.getRow(6 + rIdx);
    const zebra = rIdx % 2 === 1;
    const cells = columns.map((col) => (col.map ? col.map(row[col.key]) : row[col.key]));
    cells.forEach((val, i) => {
      const col = columns[i];
      const cell = xlRow.getCell(i + 1);
      cell.value = val === undefined ? '' : val;
      cell.font = { name: FONT, size: 10, color: { argb: INK } };
      cell.alignment = { horizontal: col.align || 'left', vertical: 'middle', wrapText: true };
      if (col.numFmt) cell.numFmt = col.numFmt;
      if (zebra) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
      cell.border = thinBorder();
    });
    xlRow.height = estimateRowHeight(cells, columns);
  });

  // Auto filter + auto-fit
  const lastDataRow = 5 + rows.length;
  sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: lastDataRow, column: totalCols } };
  autoFitColumns(sheet, columns, rows);

  // Footer signature block
  const footerStartRow = lastDataRow + 2;
  const today = new Date();
  const dateStr = `Cần Thơ, ngày ${today.getDate()} tháng ${today.getMonth() + 1} năm ${today.getFullYear()}`;

  sheet.mergeCells(footerStartRow, 1, footerStartRow, totalCols);
  const dateCell = sheet.getCell(footerStartRow, 1);
  dateCell.value = dateStr;
  dateCell.font = { name: FONT, size: 10, italic: true, color: { argb: MUTED } };
  dateCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const signRow = footerStartRow + 1;
  const signColStart = Math.floor(totalCols * 0.6) + 1;
  sheet.mergeCells(signRow, signColStart, signRow, totalCols);
  const signerCell = sheet.getCell(signRow, signColStart);
  signerCell.value = 'Người lập biểu';
  signerCell.font = { name: FONT, size: 10, bold: true, color: { argb: INK } };
  signerCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const confirmRow = signRow + 2;
  sheet.mergeCells(confirmRow, signColStart, confirmRow, totalCols);
  const confirmCell = sheet.getCell(confirmRow, signColStart);
  confirmCell.value = 'Xác nhận của Ban Tổ chức';
  confirmCell.font = { name: FONT, size: 10, bold: true, color: { argb: INK } };
  confirmCell.alignment = { horizontal: 'center', vertical: 'middle' };

  return workbook;
}

/** Ghi workbook ra response với header tải file chuẩn. */
function sendWorkbook(res, workbook, filename) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  const encodedFilename = encodeURIComponent(filename);
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodedFilename}`);
  return workbook.xlsx.write(res);
}

module.exports = {
  buildReportWorkbook,
  sendWorkbook,
  localize,
  fmtDate,
  fmtDateTime,
  buildFilterSubtitle,
  buildExportFilename,
  toAscii,
  ROLE_LABELS,
  USER_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
  SEVERITY_LABELS,
  COMPETITION_STATUS_LABELS,
  CONTACT_STATUS_LABELS,
  APPEAL_STATUS_LABELS,
};