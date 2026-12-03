const ExcelJS = require('exceljs');

/**
 * Bộ đọc & sinh biểu mẫu Excel dùng chung cho tính năng "Nhập nhanh từ tệp Excel".
 * - Sinh biểu mẫu .xlsx chuẩn CTUT gồm 2 sheet: Du_lieu_nhap + Huong_dan.
 * - Đọc & làm sạch dữ liệu theo từng dòng, hỗ trợ cả tiêu đề tiếng Việt lẫn mã cột.
 * Trả về danh sách { rowNumber, data, valid, errors[] } để FE hiển thị xem trước.
 */

const IMPORT_FONT = 'Roboto';
const NAVY = '0B2545';
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.xlsx', '.xls', '.csv'];
const ALLOWED_MIMES = [
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/csv',
  'text/csv',
];

/** Multer cấu hình sẵn: memoryStorage, 5MB, chỉ nhận .xlsx/.xls/.csv */
function buildUploadMiddleware(multer) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, cb) => {
      const name = String(file.originalname || '').toLowerCase();
      const ext = name.substring(name.lastIndexOf('.'));
      if (ALLOWED_EXTS.includes(ext) || ALLOWED_MIMES.includes(file.mimetype)) {
        return cb(null, true);
      }
      return cb(new Error('Chỉ chấp nhận tệp Excel (.xlsx, .xls) hoặc CSV (.csv).'));
    },
  });
}

/** Chuẩn hóa 1 chuỗi: trim, gộp khoảng trắng thừa */
function cleanCell(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/** Tạo workbook biểu mẫu nhập nhanh với 2 sheet */
async function buildImportTemplate({
  filename = 'mau-nhap-du-lieu.xlsx',
  sheetName = 'Du_lieu_nhap',
  columns = [],
  samples = [],
  guideLines = [],
  title = 'BIỂU MẪU NHẬP DỮ LIỆU',
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CTUT SESS';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  // Tiêu đề
  sheet.mergeCells(1, 1, 1, columns.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: IMPORT_FONT, size: 14, bold: true, color: { argb: NAVY } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 26;

  // Hàng tiêu đề cột
  const headerRow = sheet.getRow(2);
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    const label = col.required ? `${col.label} (*)` : col.label;
    cell.value = label;
    cell.font = { name: IMPORT_FONT, size: 11, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder();
    sheet.getColumn(idx + 1).width = col.width || 20;
  });
  headerRow.height = 22;

  // Dữ liệu mẫu
  samples.forEach((sample) => {
    const row = sheet.addRow(sample);
    row.font = { name: IMPORT_FONT, size: 11, color: { argb: '64748B' } };
    row.alignment = { vertical: 'middle', wrapText: true };
    row.eachCell((cell) => {
      cell.border = thinBorder();
    });
  });

  // Sheet hướng dẫn
  const guide = workbook.addWorksheet('Huong_dan');
  guide.getColumn(1).width = 100;
  guide.mergeCells(1, 1, 1, 1);
  const gTitle = guide.getCell(1, 1);
  gTitle.value = 'HƯỚNG DẪN NHẬP DỮ LIỆU';
  gTitle.font = { name: IMPORT_FONT, size: 14, bold: true, color: { argb: NAVY } };
  gTitle.alignment = { horizontal: 'left', vertical: 'middle' };
  guide.getRow(1).height = 26;

  const lines = guideLines.length ? guideLines : defaultGuideLines(columns);
  lines.forEach((line, idx) => {
    const r = idx + 3;
    const cell = guide.getCell(r, 1);
    cell.value = line;
    cell.font = { name: IMPORT_FONT, size: 11, color: { argb: '334155' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    guide.getRow(r).height = 20;
  });

  return { workbook, filename };
}

function defaultGuideLines(columns) {
  const required = columns.filter((c) => c.required).map((c) => c.label);
  return [
    '1. Không thay đổi tên các cột ở sheet "Du_lieu_nhap".',
    required.length ? `2. Các cột bắt buộc (*): ${required.join(', ')}.` : '2. Điền đầy đủ thông tin theo từng cột.',
    '3. Định dạng ngày: dd/mm/yyyy (ví dụ: 31/12/2026).',
    '4. Mỗi dòng là một bản ghi; không để trống dòng giữa chừng.',
    '5. Dòng nào sai định dạng sẽ được hệ thống báo lỗi trước khi lưu.',
    '6. Có thể xóa các dòng mẫu trước khi nhập dữ liệu thật.',
  ];
}

function thinBorder() {
  const b = { style: 'thin', color: { argb: 'CBD5E1' } };
  return { top: b, bottom: b, left: b, right: b };
}

/**
 * Đọc file Excel/CSV buffer thành rows thô (object theo tiêu đề cột).
 * Hỗ trợ .xlsx/.xls qua exceljs; .csv rudimentary parse.
 */
async function readRowsFromBuffer(buffer, originalname = '') {
  const ext = String(originalname).toLowerCase().substring(String(originalname).lastIndexOf('.'));
  if (ext === '.csv') {
    return parseCsvBuffer(buffer);
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  const rows = [];
  const headerNumber = sheet.getCell(1, 2).isMerged ? 2 : 1;
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerNumber) return;
    const obj = {};
    row.eachCell((cell, colNumber) => {
      const header = cleanCell(sheet.getRow(headerNumber).getCell(colNumber).value).replace(/\s*\(\*\)$/, '');
      if (header) obj[header] = cleanCell(cell.value);
    });
    const hasData = Object.values(obj).some((v) => v !== '');
    if (hasData) rows.push({ __rowNumber: rowNumber, ...obj });
  });
  return rows;
}

function parseCsvBuffer(buffer) {
  const text = buffer.toString('utf-8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (!lines.length) return [];
  const headers = splitCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]);
    const obj = { __rowNumber: i + 1 };
    headers.forEach((h, idx) => {
      obj[cleanCell(h)] = cleanCell(cells[idx]);
    });
    rows.push(obj);
  }
  return rows;
}

function splitCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

/**
 * Lấy giá trị của 1 cột theo nhiều alias (tiêu đề tiếng Việt hoặc mã cột).
 */
function pickField(raw, ...aliases) {
  for (const alias of aliases) {
    if (raw[alias] !== undefined && raw[alias] !== '') return raw[alias];
  }
  // so khớp không phân biệt hoa/thường
  const keys = Object.keys(raw);
  for (const alias of aliases) {
    const found = keys.find((k) => cleanCell(k).toLowerCase() === cleanCell(alias).toLowerCase());
    if (found && raw[found] !== '') return raw[found];
  }
  return '';
}

/**
 * Chuẩn hóa rows thô thành danh sách { rowNumber, data, valid, errors[] }.
 * @param {Array} rawRows rows thô từ readRowsFromBuffer
 * @param {Function} validateRow (data, rowNumber) => string[] (mảng lỗi tiếng Việt)
 * @param {Object} fieldMap { fieldName: [aliases...] }
 */
function validateRows(rawRows, fieldMap = {}, validateRow) {
  return rawRows.map((raw) => {
    const rowNumber = raw.__rowNumber || 0;
    const data = {};
    Object.entries(fieldMap).forEach(([field, aliases]) => {
      data[field] = cleanCell(pickField(raw, ...aliases));
    });
    const errors = typeof validateRow === 'function' ? validateRow(data, rowNumber) || [] : [];
    return { rowNumber, data, valid: errors.length === 0, errors };
  });
}

module.exports = {
  buildImportTemplate,
  buildUploadMiddleware,
  readRowsFromBuffer,
  validateRows,
  pickField,
  cleanCell,
  MAX_FILE_SIZE,
  ALLOWED_EXTS,
  ALLOWED_MIMES,
};
function sanitizeExtraKey(header) {
  let s = String(header || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  if (!s) return 'extraCol';
  const parts = s.split(/\s+/);
  const camel = parts.map((p, i) => i === 0 ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join('');
  return camel.replace(/[.$]/g, '') || 'extraCol';
}

function splitRowCoreAndExtra(rawRows, coreFieldMap) {
  const aliasSet = new Set();
  Object.values(coreFieldMap || {}).forEach((aliases) => { (aliases || []).forEach((a) => aliasSet.add(String(a).toLowerCase().trim())); });
  const extraMap = new Map();
  const rows = (rawRows || []).map((r) => {
    const coreData = {};
    const extraData = {};
    const headerKeys = Object.keys(r.data || r || {});
    headerKeys.forEach((h) => {
      const val = (r.data || r)[h];
      const clean = String(val || '').trim();
      const lowerH = String(h).toLowerCase().trim();
      let isCore = false;
      for (const aliases of Object.values(coreFieldMap || {})) {
        if ((aliases || []).some((a) => String(a).toLowerCase().trim() === lowerH)) { isCore = true; break; }
      }
      if (isCore) {
        // find target core key
        for (const [coreKey, aliases] of Object.entries(coreFieldMap || {})) {
          if ((aliases || []).some((a) => String(a).toLowerCase().trim() === lowerH)) { coreData[coreKey] = clean; }
        }
      } else if (clean !== '') {
        const key = sanitizeExtraKey(h);
        extraData[key] = clean;
        if (!extraMap.has(key)) extraMap.set(key, { key, label: h, sampleValues: [] });
        const meta = extraMap.get(key);
        if (meta.sampleValues.length < 3 && !meta.sampleValues.includes(clean)) meta.sampleValues.push(clean);
      }
    });
    return { rowNumber: r.rowNumber, coreData, extraData };
  });
  return { rows, extraFields: [...extraMap.values()] };
}

module.exports.sanitizeExtraKey = sanitizeExtraKey;
module.exports.splitRowCoreAndExtra = splitRowCoreAndExtra;

