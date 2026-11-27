const EvaluationRubric = require('../models/EvaluationRubric');
const Evaluation = require('../models/HumanEvaluation');
const {
  applyOfficialHeader,
  styleTableAndAutoFit,
  applyOfficialFooter,
  applyA4PrintSetup,
  createWorkbook,
  sendWorkbook,
} = require('../utils/ctutExcelBuilder');

const FORM_TYPE_LABELS = {
  ARTICLE: 'BÀI VIẾT',
  POSTER: 'POSTER',
  PITCHING: 'THUYẾT TRÌNH & PHẢN BIỆN',
};

function getRubricTemplate(rubric) {
  const formType = rubric.formType || 'ARTICLE';
  const criteria = rubric.criteria || [];

  if (formType === 'ARTICLE') {
    return buildArticleTemplate(criteria);
  } else if (formType === 'POSTER') {
    return buildPosterTemplate(criteria);
  } else if (formType === 'PITCHING') {
    return buildPitchingTemplate(criteria);
  }
  return buildArticleTemplate(criteria);
}

function buildArticleTemplate(criteria) {
  const groups = {};
  for (const c of criteria) {
    const g = c.groupNo || 1;
    if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [] };
    groups[g].items.push(c);
  }

  const rows = [];
  let criterionIndex = 0;
  const groupOrder = [1, 2, 3, 4, 5, 6];

  for (const g of groupOrder) {
    if (!groups[g]) continue;
    const group = groups[g];
    const startIdx = criterionIndex + 1;
    for (const item of group.items) {
      criterionIndex++;
      rows.push({
        type: 'criterion',
        groupNo: g,
        groupTitle: group.title,
        tt: criterionIndex,
        name: item.name,
        maxScore: item.maxScore,
        weight: item.weight,
      });
    }
    const endIdx = criterionIndex;
    if (startIdx <= endIdx) {
      rows.splice(rows.length - group.items.length, 0, {
        type: 'groupHeader',
        groupNo: g,
        groupTitle: group.title,
        startIdx,
        endIdx,
        maxScore: group.items.reduce((s, i) => s + (i.maxScore || 0), 0),
      });
    }
  }

  return { rows, totalItems: criterionIndex };
}

function buildPosterTemplate(criteria) {
  const groups = {};
  for (const c of criteria) {
    const g = c.groupNo || 1;
    if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [], maxScore: 0 };
    groups[g].items.push(c);
    groups[g].maxScore += c.maxScore || 0;
  }

  const rows = [];
  const groupOrder = [1, 2, 3, 4];

  for (const g of groupOrder) {
    if (!groups[g]) continue;
    const group = groups[g];
    rows.push({
      type: 'groupHeader',
      groupNo: g,
      groupTitle: group.title,
      maxScore: group.maxScore,
    });
    for (const item of group.items) {
      rows.push({
        type: 'criterion',
        groupNo: g,
        name: item.name,
        maxScore: item.maxScore,
        weight: item.weight,
      });
    }
  }

  return { rows, totalItems: criteria.length };
}

function buildPitchingTemplate(criteria) {
  const rows = [];
  for (let i = 0; i < criteria.length; i++) {
    const c = criteria[i];
    rows.push({
      type: 'criterion',
      tt: i + 1,
      name: c.name,
      maxScore: c.maxScore,
      weight: c.weight,
    });
  }
  return { rows, totalItems: criteria.length };
}

async function handleExportRubricExcel(req, res, next) {
  try {
    const { rubricId } = req.params;
    const { filled } = req.query;

    const rubric = await EvaluationRubric.findById(rubricId).lean();
    if (!rubric) {
      return res.status(404).json({ success: false, message: 'Bộ tiêu chí không tồn tại.' });
    }

    let evaluation = null;
    if (filled === 'true') {
      evaluation = await Evaluation.findOne({ rubricVersionId: rubricId, status: { $ne: 'DRAFT' } })
        .populate('evaluatorId', 'fullName email')
        .populate('projectId', 'code title')
        .lean();
    }

    const template = getRubricTemplate(rubric);
    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet(`Mẫu ${FORM_TYPE_LABELS[rubric.formType] || '01'}`);

    const totalCols = 4;
    const title = `PHIẾU ĐÁNH GIÁ ${FORM_TYPE_LABELS[rubric.formType] || 'BÀI VIẾT'}`;
    const subtitle = rubric.name;
    const metaLines = [
      `1. Họ tên thành viên hội đồng: ${evaluation?.evaluatorId?.fullName || '........................................................'}`,
      `2. Mã dự án: ${evaluation?.projectId?.code || '........................................................'}`,
      `3. Tên dự án: ${evaluation?.projectId?.title || '........................................................'}`,
    ];

    const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

    const colConfigs = [
      { width: 8, align: 'center' },
      { width: 55, align: 'left' },
      { width: 15, align: 'center', numFmt: '#,##0' },
      { width: 15, align: 'center', numFmt: '#,##0' },
    ];

    const headerRowIdx = headerEndRow;
    sheet.getCell(headerRowIdx, 1).value = 'TT';
    sheet.getCell(headerRowIdx, 2).value = 'Tiêu chí';
    sheet.getCell(headerRowIdx, 3).value = 'Điểm tối đa';
    sheet.getCell(headerRowIdx, 4).value = 'Điểm';

    let currentRow = headerRowIdx + 1;
    let criterionCount = 0;

    if (rubric.formType === 'ARTICLE') {
      const groups = {};
      for (const c of rubric.criteria || []) {
        const g = c.groupNo || 1;
        if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [] };
        groups[g].items.push(c);
      }

      const groupOrder = [1, 2, 3, 4, 5, 6];
      for (const g of groupOrder) {
        if (!groups[g]) continue;
        const group = groups[g];
        const startRow = currentRow;

        sheet.mergeCells(currentRow, 1, currentRow + group.items.length - 1, 1);
        const ttCell = sheet.getCell(currentRow, 1);
        ttCell.value = g;
        ttCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        ttCell.font = { name: 'Times New Roman', size: 12, bold: true };

        sheet.getCell(currentRow, 2).value = group.title;
        sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
        sheet.getCell(currentRow, 3).value = group.items.reduce((s, i) => s + (i.maxScore || 0), 0);
        sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
        sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.getCell(currentRow, 4).value = '';
        sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };

        for (let i = 0; i < group.items.length; i++) {
          const item = group.items[i];
          const r = currentRow + i;
          if (i > 0) {
            sheet.getCell(r, 1).value = '';
            sheet.getCell(r, 2).value = item.name;
            sheet.getCell(r, 3).value = item.maxScore;
            sheet.getCell(r, 3).alignment = { horizontal: 'center', vertical: 'middle' };
            if (evaluation?.scores?.get?.(item._id?.toString())) {
              sheet.getCell(r, 4).value = evaluation.scores.get(item._id.toString());
            } else {
              sheet.getCell(r, 4).value = '';
            }
            sheet.getCell(r, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          }
          criterionCount++;
        }
        currentRow += group.items.length;
      }
    } else if (rubric.formType === 'POSTER') {
      const groups = {};
      for (const c of rubric.criteria || []) {
        const g = c.groupNo || 1;
        if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [], maxScore: 0 };
        groups[g].items.push(c);
        groups[g].maxScore += c.maxScore || 0;
      }

      const groupOrder = [1, 2, 3, 4];
      for (const g of groupOrder) {
        if (!groups[g]) continue;
        const group = groups[g];
        const startRow = currentRow;

        sheet.mergeCells(currentRow, 1, currentRow + group.items.length, 1);
        const ttCell = sheet.getCell(currentRow, 1);
        ttCell.value = g;
        ttCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        ttCell.font = { name: 'Times New Roman', size: 12, bold: true };

        sheet.getCell(currentRow, 2).value = group.title;
        sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
        sheet.getCell(currentRow, 3).value = group.maxScore;
        sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
        sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.getCell(currentRow, 4).value = '';
        sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
        currentRow++;

        for (const item of group.items) {
          sheet.getCell(currentRow, 1).value = '';
          sheet.getCell(currentRow, 2).value = item.name;
          sheet.getCell(currentRow, 3).value = item.maxScore;
          sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
          if (evaluation?.scores?.get?.(item._id?.toString())) {
            sheet.getCell(currentRow, 4).value = evaluation.scores.get(item._id.toString());
          } else {
            sheet.getCell(currentRow, 4).value = '';
          }
          sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          currentRow++;
          criterionCount++;
        }
      }
    } else if (rubric.formType === 'PITCHING') {
      for (let i = 0; i < rubric.criteria.length; i++) {
        const c = rubric.criteria[i];
        sheet.getCell(currentRow, 1).value = i + 1;
        sheet.getCell(currentRow, 1).alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.getCell(currentRow, 2).value = c.name;
        sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, italic: true };
        sheet.getCell(currentRow, 3).value = c.maxScore;
        sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
        if (evaluation?.scores?.get?.(c._id?.toString())) {
          sheet.getCell(currentRow, 4).value = evaluation.scores.get(c._id.toString());
        } else {
          sheet.getCell(currentRow, 4).value = '';
        }
        sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
        currentRow++;
        criterionCount++;
      }
    }

    const endDataRow = currentRow - 1;
    styleTableAndAutoFit(sheet, {
      headerRowIdx,
      startDataRow: headerRowIdx + 1,
      endDataRow,
      colConfigs,
    });

    sheet.getCell(currentRow, 1).value = '';
    sheet.getCell(currentRow, 2).value = 'Tổng';
    sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
    sheet.getCell(currentRow, 2).alignment = { horizontal: 'right', vertical: 'middle' };
    const maxCol = 'C';
    const scoreCol = 'D';
    sheet.getCell(currentRow, 3).value = { formula: `SUM(${maxCol}${headerRowIdx + 1}:${maxCol}${endDataRow})`, result: 100 };
    sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
    sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getCell(currentRow, 3).numFmt = '#,##0';
    sheet.getCell(currentRow, 4).value = { formula: `SUM(${scoreCol}${headerRowIdx + 1}:${scoreCol}${endDataRow})` };
    sheet.getCell(currentRow, 4).font = { name: 'Times New Roman', size: 12, bold: true };
    sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getCell(currentRow, 4).numFmt = '#,##0';
    currentRow++;

    applyOfficialFooter(sheet, { totalCols, startRow: currentRow, signerTitle: 'Người đánh giá', includeFeedbackLines: true });
    applyA4PrintSetup(sheet, { orientation: 'portrait' });

    const filename = `Phieu_Danh_Gia_${FORM_TYPE_LABELS[rubric.formType] || 'Bai_Viet'}_${rubric.code || rubric._id}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) {
    next(e);
  }
}

async function handleExportAllRubricsExcel(req, res, next) {
  try {
    const rubrics = await EvaluationRubric.find({ status: 'Active' }).lean();

    const workbook = await createWorkbook();

    for (const rubric of rubrics) {
      const formType = rubric.formType || 'ARTICLE';
      const sheetName = `Mẫu ${formType === 'ARTICLE' ? '01' : formType === 'POSTER' ? '02' : '03'} - ${FORM_TYPE_LABELS[formType]}`;
      const sheet = workbook.addWorksheet(sheetName);

      const totalCols = 4;
      const title = `PHIẾU ĐÁNH GIÁ ${FORM_TYPE_LABELS[formType] || 'BÀI VIẾT'}`;
      const subtitle = rubric.name;
      const metaLines = [
        '1. Họ tên thành viên hội đồng: ........................................................',
        '2. Mã dự án: ........................................................',
        '3. Tên dự án: ........................................................',
      ];

      const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

      const colConfigs = [
        { width: 8, align: 'center' },
        { width: 55, align: 'left' },
        { width: 15, align: 'center', numFmt: '#,##0' },
        { width: 15, align: 'center', numFmt: '#,##0' },
      ];

      const headerRowIdx = headerEndRow;
      sheet.getCell(headerRowIdx, 1).value = 'TT';
      sheet.getCell(headerRowIdx, 2).value = 'Tiêu chí';
      sheet.getCell(headerRowIdx, 3).value = 'Điểm tối đa';
      sheet.getCell(headerRowIdx, 4).value = 'Điểm';

      let currentRow = headerRowIdx + 1;
      let criterionCount = 0;

      if (formType === 'ARTICLE') {
        const groups = {};
        for (const c of rubric.criteria || []) {
          const g = c.groupNo || 1;
          if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [] };
          groups[g].items.push(c);
        }

        const groupOrder = [1, 2, 3, 4, 5, 6];
        for (const g of groupOrder) {
          if (!groups[g]) continue;
          const group = groups[g];

          sheet.mergeCells(currentRow, 1, currentRow + group.items.length - 1, 1);
          const ttCell = sheet.getCell(currentRow, 1);
          ttCell.value = g;
          ttCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          ttCell.font = { name: 'Times New Roman', size: 12, bold: true };

          sheet.getCell(currentRow, 2).value = group.title;
          sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
          sheet.getCell(currentRow, 3).value = group.items.reduce((s, i) => s + (i.maxScore || 0), 0);
          sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
          sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
          sheet.getCell(currentRow, 4).value = '';
          sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };

          for (let i = 0; i < group.items.length; i++) {
            const item = group.items[i];
            const r = currentRow + i;
            if (i > 0) {
              sheet.getCell(r, 1).value = '';
              sheet.getCell(r, 2).value = item.name;
              sheet.getCell(r, 3).value = item.maxScore;
              sheet.getCell(r, 3).alignment = { horizontal: 'center', vertical: 'middle' };
              sheet.getCell(r, 4).value = '';
              sheet.getCell(r, 4).alignment = { horizontal: 'center', vertical: 'middle' };
            }
            criterionCount++;
          }
          currentRow += group.items.length;
        }
      } else if (formType === 'POSTER') {
        const groups = {};
        for (const c of rubric.criteria || []) {
          const g = c.groupNo || 1;
          if (!groups[g]) groups[g] = { title: c.groupTitle || `Nhóm ${g}`, items: [], maxScore: 0 };
          groups[g].items.push(c);
          groups[g].maxScore += c.maxScore || 0;
        }

        const groupOrder = [1, 2, 3, 4];
        for (const g of groupOrder) {
          if (!groups[g]) continue;
          const group = groups[g];
          const startRow = currentRow;

          sheet.mergeCells(currentRow, 1, currentRow + group.items.length, 1);
          const ttCell = sheet.getCell(currentRow, 1);
          ttCell.value = g;
          ttCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          ttCell.font = { name: 'Times New Roman', size: 12, bold: true };

          sheet.getCell(currentRow, 2).value = group.title;
          sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
          sheet.getCell(currentRow, 3).value = group.maxScore;
          sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
          sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
          sheet.getCell(currentRow, 4).value = '';
          sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          currentRow++;

          for (const item of group.items) {
            sheet.getCell(currentRow, 1).value = '';
            sheet.getCell(currentRow, 2).value = item.name;
            sheet.getCell(currentRow, 3).value = item.maxScore;
            sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
            sheet.getCell(currentRow, 4).value = '';
            sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
            currentRow++;
            criterionCount++;
          }
        }
      } else if (formType === 'PITCHING') {
        for (let i = 0; i < rubric.criteria.length; i++) {
          const c = rubric.criteria[i];
          sheet.getCell(currentRow, 1).value = i + 1;
          sheet.getCell(currentRow, 1).alignment = { horizontal: 'center', vertical: 'middle' };
          sheet.getCell(currentRow, 2).value = c.name;
          sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, italic: true };
          sheet.getCell(currentRow, 3).value = c.maxScore;
          sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
          sheet.getCell(currentRow, 4).value = '';
          sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          currentRow++;
          criterionCount++;
        }
      }

      const endDataRow = currentRow - 1;
      styleTableAndAutoFit(sheet, {
        headerRowIdx,
        startDataRow: headerRowIdx + 1,
        endDataRow,
        colConfigs,
      });

      sheet.getCell(currentRow, 1).value = '';
      sheet.getCell(currentRow, 2).value = 'Tổng';
      sheet.getCell(currentRow, 2).font = { name: 'Times New Roman', size: 12, bold: true };
      sheet.getCell(currentRow, 2).alignment = { horizontal: 'right', vertical: 'middle' };
      const maxCol = 'C';
      const scoreCol = 'D';
      sheet.getCell(currentRow, 3).value = { formula: `SUM(${maxCol}${headerRowIdx + 1}:${maxCol}${endDataRow})`, result: 100 };
      sheet.getCell(currentRow, 3).font = { name: 'Times New Roman', size: 12, bold: true };
      sheet.getCell(currentRow, 3).alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getCell(currentRow, 3).numFmt = '#,##0';
      sheet.getCell(currentRow, 4).value = { formula: `SUM(${scoreCol}${headerRowIdx + 1}:${scoreCol}${endDataRow})` };
      sheet.getCell(currentRow, 4).font = { name: 'Times New Roman', size: 12, bold: true };
      sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getCell(currentRow, 4).numFmt = '#,##0';
      currentRow++;

      applyOfficialFooter(sheet, { totalCols, startRow: currentRow, signerTitle: 'Người đánh giá', includeFeedbackLines: true });
      applyA4PrintSetup(sheet, { orientation: 'portrait' });
    }

    const filename = `Phieu_Danh_Gia_Tron_Bo_3_Mau_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) {
    next(e);
  }
}

module.exports = {
  handleExportRubricExcel,
  handleExportAllRubricsExcel,
};