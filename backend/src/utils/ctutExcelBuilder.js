const ExcelJS = require('exceljs');

const CTUT_FONT = 'Times New Roman';
const HEADER_FONT_SIZE = 14;
const SUBTITLE_FONT_SIZE = 13;
const CONTENT_FONT_SIZE = 12;
const TABLE_HEADER_FILL = 'E9EFF6';
const TABLE_BORDER_COLOR = '334155';
const ROW_MIN_HEIGHT = 24;

const defaultStyle = {
  font: { name: CTUT_FONT, size: CONTENT_FONT_SIZE },
  alignment: { vertical: 'middle', wrapText: true },
  border: {
    top: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
    bottom: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
    left: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
    right: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
  },
};

function applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines = [] }) {
  sheet.mergeCells(1, 1, 1, Math.ceil(totalCols / 2));
  sheet.mergeCells(1, Math.ceil(totalCols / 2) + 1, 1, totalCols);

  const leftTitle = sheet.getCell(1, 1);
  leftTitle.value = 'UBND THÀNH PHỐ CẦN THƠ';
  leftTitle.font = { name: CTUT_FONT, size: HEADER_FONT_SIZE, bold: true };
  leftTitle.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  const rightTitle = sheet.getCell(1, Math.ceil(totalCols / 2) + 1);
  rightTitle.value = 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM';
  rightTitle.font = { name: CTUT_FONT, size: HEADER_FONT_SIZE, bold: true };
  rightTitle.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  sheet.mergeCells(2, 1, 2, Math.ceil(totalCols / 2));
  sheet.mergeCells(2, Math.ceil(totalCols / 2) + 1, 2, totalCols);

  const leftSub = sheet.getCell(2, 1);
  leftSub.value = 'TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ';
  leftSub.font = { name: CTUT_FONT, size: SUBTITLE_FONT_SIZE, bold: true, underline: true };
  leftSub.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  const rightSub = sheet.getCell(2, Math.ceil(totalCols / 2) + 1);
  rightSub.value = 'Độc lập - Tự do - Hạnh phúc';
  rightSub.font = { name: CTUT_FONT, size: SUBTITLE_FONT_SIZE, bold: true };
  rightSub.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  rightSub.border = { bottom: { style: 'thin', color: { argb: '000000' } } };

  let rowIdx = 3;
  if (title) {
    sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
    const titleCell = sheet.getCell(rowIdx, 1);
    titleCell.value = title.toUpperCase();
    titleCell.font = { name: CTUT_FONT, size: HEADER_FONT_SIZE, bold: true };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    rowIdx++;
  }
  if (subtitle) {
    sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
    const subCell = sheet.getCell(rowIdx, 1);
    subCell.value = subtitle;
    subCell.font = { name: CTUT_FONT, size: SUBTITLE_FONT_SIZE, bold: true };
    subCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    rowIdx++;
  }
  if (metaLines.length) {
    for (const line of metaLines) {
      sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
      const metaCell = sheet.getCell(rowIdx, 1);
      metaCell.value = line;
      metaCell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE };
      metaCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      rowIdx++;
    }
  }
  return rowIdx + 1;
}

function calculateRowHeight(text, colWidth) {
  if (!text) return ROW_MIN_HEIGHT;
  const lines = String(text).split('\n');
  const charWidth = 0.85;
  let maxHeight = 0;
  for (const line of lines) {
    const lineHeight = Math.ceil(line.length * charWidth / colWidth) * 15 + 8;
    maxHeight = Math.max(maxHeight, lineHeight);
  }
  return Math.max(maxHeight + lines.length * 2, ROW_MIN_HEIGHT);
}

function styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow, endDataRow, colConfigs }) {
  const totalCols = colConfigs.length;

  for (let c = 1; c <= totalCols; c++) {
    const cell = sheet.getCell(headerRowIdx, c);
    cell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE, bold: true, color: { argb: '1E3A5F' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TABLE_HEADER_FILL } };
    cell.border = {
      top: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
      bottom: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
      left: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
      right: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
    };
  }

  for (let r = startDataRow; r <= endDataRow; r++) {
    let maxRowHeight = ROW_MIN_HEIGHT;
    for (let c = 1; c <= totalCols; c++) {
      const cell = sheet.getCell(r, c);
      const config = colConfigs[c - 1] || {};
      cell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE };
      cell.alignment = {
        horizontal: config.align || 'left',
        vertical: 'middle',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
        bottom: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
        left: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
        right: { style: 'thin', color: { argb: TABLE_BORDER_COLOR } },
      };
      if (config.numFmt) {
        cell.numFmt = config.numFmt;
      }
      const colWidth = config.width || 15;
      const h = calculateRowHeight(cell.value, colWidth);
      maxRowHeight = Math.max(maxRowHeight, h);
    }
    sheet.getRow(r).height = maxRowHeight;
  }

  for (let c = 1; c <= totalCols; c++) {
    const config = colConfigs[c - 1] || {};
    sheet.getColumn(c).width = config.width || 15;
  }
}

function applyOfficialFooter(sheet, { totalCols, startRow, signerTitle = 'Người đánh giá', includeFeedbackLines = false }) {
  let rowIdx = startRow;
  if (includeFeedbackLines) {
    sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
    const feedbackTitle = sheet.getCell(rowIdx, 1);
    feedbackTitle.value = '6. Ý kiến và kiến nghị khác (nếu có):';
    feedbackTitle.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE, bold: true };
    feedbackTitle.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    rowIdx++;

    for (let i = 0; i < 3; i++) {
      sheet.mergeCells(rowIdx, 1, rowIdx, totalCols);
      const lineCell = sheet.getCell(rowIdx, 1);
      lineCell.value = '................................................................................................................';
      lineCell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE };
      lineCell.alignment = { horizontal: 'left', vertical: 'middle' };
      rowIdx++;
    }
    rowIdx++;
  }

  const today = new Date();
  const dateStr = `Cần Thơ, ngày ${today.getDate()} tháng ${today.getMonth() + 1} năm ${today.getFullYear()}`;

  const signColStart = Math.floor(totalCols * 0.6) + 1;
  sheet.mergeCells(rowIdx, signColStart, rowIdx, totalCols);
  const dateCell = sheet.getCell(rowIdx, signColStart);
  dateCell.value = dateStr;
  dateCell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE, italic: true };
  dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
  rowIdx++;

  sheet.mergeCells(rowIdx, signColStart, rowIdx, totalCols);
  const signerCell = sheet.getCell(rowIdx, signColStart);
  signerCell.value = signerTitle;
  signerCell.font = { name: CTUT_FONT, size: CONTENT_FONT_SIZE, bold: true };
  signerCell.alignment = { horizontal: 'center', vertical: 'middle' };
}

function applyA4PrintSetup(sheet, { orientation = 'portrait' } = {}) {
  sheet.pageSetup = {
    paperSize: 9,
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    showGridLines: orientation === 'portrait' ? false : true,
  };
}

async function createWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CTUT SESS';
  workbook.created = new Date();
  workbook.modified = new Date();
  return workbook;
}

function sendWorkbook(res, workbook, filename) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const encodedFilename = encodeURIComponent(filename);
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodedFilename}`);
  return workbook.xlsx.write(res);
}

module.exports = {
  applyOfficialHeader,
  styleTableAndAutoFit,
  applyOfficialFooter,
  applyA4PrintSetup,
  createWorkbook,
  sendWorkbook,
  CTUT_FONT,
  CONTENT_FONT_SIZE,
  HEADER_FONT_SIZE,
  SUBTITLE_FONT_SIZE,
};