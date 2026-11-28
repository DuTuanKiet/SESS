const adminEvaluationService = require('../services/adminEvaluationService');
const evaluationMigrationService = require('../services/evaluationMigrationService');
const Evaluation = require('../models/HumanEvaluation');
const EvaluationRubric = require('../models/EvaluationRubric');
const Project = require('../models/Project');
const {
  applyOfficialHeader,
  styleTableAndAutoFit,
  applyOfficialFooter,
  applyA4PrintSetup,
  createWorkbook,
  sendWorkbook,
} = require('../utils/ctutExcelBuilder');

const assignJudge = async (req, res, next) => {
  try {
    const data = await adminEvaluationService.assignJudgeToProject({
      adminId: req.user?.id,
      adminUser: req.user,
      evaluationRoundId: req.body.evaluationRoundId,
      projectId: req.body.projectId,
      evaluatorId: req.body.evaluatorId,
      rubricVersionId: req.body.rubricVersionId,
      req,
    });
    return res.status(data.created ? 201 : 200).json({
      success: true,
      code: data.created ? 'JUDGE_EVALUATION_ASSIGNED' : 'JUDGE_EVALUATION_ALREADY_EXISTS',
      message: data.created
        ? 'Phân công giám khảo và tạo phiếu DRAFT thành công.'
        : 'Phiếu chấm đã tồn tại; đã đồng bộ thông tin cần thiết.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const bulkAssignJudges = async (req, res, next) => {
  try {
    const data = await adminEvaluationService.bulkAssignJudges({
      adminId: req.user?.id,
      adminUser: req.user,
      evaluationRoundId: req.body.evaluationRoundId,
      projectIds: req.body.projectIds,
      judgeIds: req.body.judgeIds,
      rubricVersionId: req.body.rubricVersionId,
      councilId: req.body.councilId,
      req,
    });
    return res.status(201).json({
      success: true,
      code: 'JUDGE_BULK_ASSIGNED',
      message: 'Phân công giám khảo hàng loạt hoàn tất.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const listRoundAssignments = async (req, res, next) => {
  try {
    const data = await adminEvaluationService.listRoundAssignments(req.params.evaluationRoundId);
    return res.status(200).json({
      success: true,
      code: 'ROUND_ASSIGNMENTS_FETCHED',
      message: 'Lấy danh sách phân công giám khảo theo đợt thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getRoundResults = async (req, res, next) => {
  try {
    const data = await adminEvaluationService.getRoundResults(req.params.evaluationRoundId);
    return res.status(200).json({
      success: true,
      code: 'ROUND_RESULTS_FETCHED',
      message: 'Tổng hợp kết quả vòng thi thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const listEvaluations = async (req, res, next) => {
  try {
    const data = await adminEvaluationService.listEvaluations(req.query);
    return res.status(200).json({
      success: true,
      code: 'EVALUATIONS_FETCHED',
      message: 'Lấy danh sách phiếu chấm thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

const migrateLegacyEvaluations = async (req, res, next) => {
  try {
    const dryRun = req.body?.dryRun !== false;
    const limit = Number.isInteger(req.body?.limit) ? req.body.limit : 0;
    const report = await evaluationMigrationService.migrateLegacyEvaluationSubmissions({
      actor: req.user,
      req,
      dryRun,
      limit,
    });

    return res.status(200).json({
      success: true,
      code: dryRun ? 'EVALUATION_MIGRATION_DRY_RUN_COMPLETED' : 'EVALUATION_MIGRATION_COMPLETED',
      message: dryRun
        ? 'Dry-run migration hoàn tất. Không có dữ liệu nào được ghi vào database.'
        : 'Migration legacy evaluations hoàn tất.',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

const exportEvaluationExcel = async (req, res, next) => {
  try {
    const { evaluationId } = req.params;

    const evaluation = await Evaluation.findById(evaluationId)
      .populate('evaluatorId', 'fullName email')
      .populate('projectId', 'code title')
      .populate('rubricVersionId')
      .lean();

    if (!evaluation) {
      return res.status(404).json({ success: false, message: 'Phiếu chấm không tồn tại.' });
    }

    const rubric = evaluation.rubricVersionId;
    if (!rubric) {
      return res.status(400).json({ success: false, message: 'Phiếu chấm chưa có bộ tiêu chí.' });
    }

    const formType = rubric.formType || 'ARTICLE';
    const formTypeLabels = {
      ARTICLE: 'BÀI VIẾT',
      POSTER: 'POSTER',
      PITCHING: 'THUYẾT TRÌNH & PHẢN BIỆN',
    };

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet(`Phieu_Cham_${evaluation.projectId?.code || 'Project'}`);

    const totalCols = 4;
    const title = `PHIẾU ĐÁNH GIÁ ${formTypeLabels[formType] || 'BÀI VIẾT'}`;
    const subtitle = rubric.name;
    const metaLines = [
      `1. Họ tên thành viên hội đồng: ${evaluation.evaluatorId?.fullName || '........................................................'}`,
      `2. Mã dự án: ${evaluation.projectId?.code || '........................................................'}`,
      `3. Tên dự án: ${evaluation.projectId?.title || '........................................................'}`,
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
    const scores = evaluation.scores || new Map();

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
            const score = scores.get(item._id?.toString());
            sheet.getCell(r, 4).value = score !== undefined ? score : '';
            sheet.getCell(r, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          }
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
          const score = scores.get(item._id?.toString());
          sheet.getCell(currentRow, 4).value = score !== undefined ? score : '';
          sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
          currentRow++;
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
        const score = scores.get(c._id?.toString());
        sheet.getCell(currentRow, 4).value = score !== undefined ? score : '';
        sheet.getCell(currentRow, 4).alignment = { horizontal: 'center', vertical: 'middle' };
        currentRow++;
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

    if (evaluation.feedback) {
      applyOfficialFooter(sheet, { totalCols, startRow: currentRow, signerTitle: 'Người đánh giá', includeFeedbackLines: true });
      sheet.getCell(currentRow + 1, 1).value = evaluation.feedback;
      sheet.getCell(currentRow + 1, 1).alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
    } else {
      applyOfficialFooter(sheet, { totalCols, startRow: currentRow, signerTitle: 'Người đánh giá', includeFeedbackLines: true });
    }

    applyA4PrintSetup(sheet, { orientation: 'portrait' });

    const filename = `Phieu_Cham_${formTypeLabels[formType] || 'Bai_Viet'}_${evaluation.projectId?.code || 'Project'}_${evaluation._id}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) {
    next(e);
  }
};

module.exports = {
  assignJudge,
  bulkAssignJudges,
  listRoundAssignments,
  getRoundResults,
  listEvaluations,
  migrateLegacyEvaluations,
  exportEvaluationExcel,
};
