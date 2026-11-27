const CatalogItem = require('../models/CatalogItem');
const Project = require('../models/Project');
const User = require('../models/User');
const EvaluationRound = require('../models/EvaluationRound');
const rubricService = require('../services/rubricService');
const mentorService = require('../services/mentorService');
const adminEvaluationService = require('../services/adminEvaluationService');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, USER_ROLES } = require('../utils/constants');
const ApiError = require('../utils/apiError');
const importer = require('../utils/ctutExcelImporter');

const CATALOG_TYPES = {
  FACULTY: { slug: 'faculties', label: 'Khoa/Đơn vị' },
  PROJECT_CATEGORY: { slug: 'project-categories', label: 'Loại dự án' },
  EVIDENCE_TYPE: { slug: 'evidence-types', label: 'Loại minh chứng' },
};

function normalizeType(type) {
  const t = String(type || '').toUpperCase();
  return CATALOG_TYPES[t] ? t : null;
}

// ---------------------------------------------------------------------------
// 2) DANH MỤC KHOA & LĨNH VỰC
// ---------------------------------------------------------------------------
const catalogFieldMap = { code: ['Mã', 'Ma', 'code'], name: ['Tên', 'Ten', 'name'], description: ['Mô tả', 'Mo ta', 'description'] };

function validateCatalogRow(data) {
  const errors = [];
  if (!data.code) errors.push('Thiếu mã danh mục (*).');
  if (!data.name) errors.push('Thiếu tên danh mục (*).');
  return errors;
}

async function catalogImportTemplate(req, res, next) {
  try {
    const type = normalizeType(req.query.type || req.params.type);
    if (!type) throw ApiError.badRequest('Loại danh mục không hợp lệ.', 'INVALID_CATALOG_TYPE');
    const { workbook, filename } = await importer.buildImportTemplate({
      filename: `Mau_nhap_${CATALOG_TYPES[type].slug}.xlsx`,
      title: `BIỂU MẪU NHẬP ${CATALOG_TYPES[type].label.toUpperCase()}`,
      columns: [
        { label: 'Mã danh mục', required: true, width: 22 },
        { label: 'Tên danh mục', required: true, width: 32 },
        { label: 'Mô tả', width: 40 },
      ],
      samples: [['CNTT', 'Công nghệ thông tin', 'Khoa Công nghệ thông tin'], ['CK', 'Cơ khí', 'Khoa Cơ khí']],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
}

async function catalogImportPreview(req, res, next) {
  try {
    const type = normalizeType(req.body?.type || req.query.type);
    if (!type) throw ApiError.badRequest('Loại danh mục không hợp lệ.', 'INVALID_CATALOG_TYPE');
    const rawRows = await importer.readRowsFromBuffer(req.file?.buffer, req.file?.originalname)
      .catch(() => importer.validateRows([], {}, () => []));
    const rows = importer.validateRows(rawRows, catalogFieldMap, validateCatalogRow);
    const existing = await CatalogItem.find({ type }).select('code name').lean();
    const existingCodes = new Set(existing.map((e) => String(e.code).toUpperCase()));
    rows.forEach((row) => {
      if (row.valid && existingCodes.has(row.data.code.toUpperCase())) {
        row.valid = false;
        row.errors.push('Mã danh mục đã tồn tại.');
      }
    });
    return res.status(200).json({ success: true, data: { rows, total: rows.length, valid: rows.filter((r) => r.valid).length } });
  } catch (e) { next(e); }
}

async function catalogImportCommit(req, res, next) {
  try {
    const type = normalizeType(req.body?.type || req.query.type);
    if (!type) throw ApiError.badRequest('Loại danh mục không hợp lệ.', 'INVALID_CATALOG_TYPE');
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    let created = 0; let skipped = 0;
    const errors = [];
    for (let i = 0; i < rows.length; i += 1) {
      const data = rows[i]?.data || rows[i] || {};
      const code = importer.cleanCell(data.code).toUpperCase();
      const name = importer.cleanCell(data.name);
      try {
        if (!code || !name) throw new Error('Thiếu mã hoặc tên danh mục.');
        const dup = await CatalogItem.findOne({ type, code }).lean();
        if (dup) { skipped += 1; continue; }
        await CatalogItem.create({ type, code, name, description: importer.cleanCell(data.description), createdBy: req.user?._id, updatedBy: req.user?._id });
        created += 1;
      } catch (err) { skipped += 1; errors.push({ row: i + 1, reason: err.message }); }
    }
    if (created > 0) {
      await logAuditAction({ actor: req.user, action: AUDIT_ACTIONS.CREATE_CATALOG, targetEntity: AUDIT_ENTITIES.CATALOGS, targetId: null, newValues: { imported: created, skipped, type }, req });
    }
    return res.status(201).json({ success: true, message: `Đã nhập ${created} danh mục${skipped ? `, bỏ qua ${skipped}` : ''}.`, data: { created, skipped, errors } });
  } catch (e) { next(e); }
}

// ---------------------------------------------------------------------------
// 3) BỘ TIÊU CHÍ CHẤM ĐIỂM
// ---------------------------------------------------------------------------
const rubricFieldMap = { groupTitle: ['Nhóm tiêu chí', 'Nhom tieu chi', 'groupTitle'], code: ['Mã tiêu chí', 'Ma tieu chi', 'code'], name: ['Tên tiêu chí', 'Ten tieu chi', 'name'], maxScore: ['Điểm tối đa', 'Diem toi da', 'maxScore'] };

function validateRubricRow(data) {
  const errors = [];
  if (!data.name) errors.push('Thiếu tên tiêu chí (*).');
  const score = Number(data.maxScore);
  if (!data.maxScore || Number.isNaN(score) || score <= 0) errors.push('Điểm tối đa phải là số dương (*).');
  return errors;
}

async function rubricImportTemplate(req, res, next) {
  try {
    const { workbook, filename } = await importer.buildImportTemplate({
      filename: 'Mau_nhap_bo_tieu_chi.xlsx',
      title: 'BIỂU MẪU NHẬP BỘ TIÊU CHÍ CHẤM ĐIỂM',
      columns: [
        { label: 'Nhóm tiêu chí', width: 24 },
        { label: 'Mã tiêu chí', width: 18 },
        { label: 'Tên tiêu chí', required: true, width: 36 },
        { label: 'Điểm tối đa', required: true, width: 16 },
      ],
      samples: [['Nội dung', 'ND1', 'Tính mới và sáng tạo', 30], ['Nội dung', 'ND2', 'Tính khả thi', 40], ['Hình thức', 'HT1', 'Trình bày', 30]],
      guideLines: [
        '1. Mỗi dòng là một tiêu chí; cột "Điểm tối đa" bắt buộc.',
        '2. Tổng "Điểm tối đa" của tất cả tiêu chí phải bằng đúng 100.',
        '3. "Nhóm tiêu chí" dùng để gom nhóm (không bắt buộc).',
        '4. Hệ thống sẽ kiểm tra tổng điểm trước khi lưu.',
      ],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
}

function buildRubricPayloadFromRows(rows) {
  const criteria = rows.map((r, idx) => ({
    code: importer.cleanCell(r.code),
    groupNo: idx + 1,
    groupTitle: importer.cleanCell(r.groupTitle) || `Nhóm ${idx + 1}`,
    name: importer.cleanCell(r.name),
    maxScore: Number(r.maxScore) || 0,
    weight: Number(r.maxScore) || 0,
    minScore: 0,
    order: idx,
  }));
  const maxTotalScore = criteria.reduce((s, c) => s + (c.maxScore || 0), 0);
  return { criteria, maxTotalScore };
}

async function rubricImportPreview(req, res, next) {
  try {
    const rawRows = req.file?.buffer
      ? await importer.readRowsFromBuffer(req.file.buffer, req.file.originalname)
      : (Array.isArray(req.body?.rows) ? req.body.rows.map((r, i) => ({ __rowNumber: i + 1, ...(r.data || r) })) : []);
    const rows = importer.validateRows(rawRows, rubricFieldMap, validateRubricRow);
    const { maxTotalScore } = buildRubricPayloadFromRows(rows.filter((r) => r.valid).map((r) => r.data));
    const totalOk = maxTotalScore === 100;
    if (!totalOk) rows.forEach((r) => { if (r.valid) { r.valid = false; r.errors.push(`Tổng điểm tối đa đang là ${maxTotalScore}, phải bằng đúng 100.`); } });
    return res.status(200).json({ success: true, data: { rows, total: rows.length, valid: rows.filter((r) => r.valid).length, maxTotalScore, totalOk } });
  } catch (e) { next(e); }
}

async function rubricImportCommit(req, res, next) {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const validRows = rows.filter((r) => (r.data || r).name && Number((r.data || r).maxScore) > 0);
    const { criteria, maxTotalScore } = buildRubricPayloadFromRows(validRows.map((r) => r.data || r));
    if (maxTotalScore !== 100) throw ApiError.badRequest(`Tổng điểm tối đa phải bằng đúng 100 (hiện tại ${maxTotalScore}).`, 'RUBRIC_TOTAL_NOT_100');
    const rubric = await rubricService.createRubric({
      code: importer.cleanCell(req.body?.code) || `RUBRIC-${Date.now()}`,
      formType: req.body?.formType || 'ARTICLE',
      maxTotalScore: 100,
      name: importer.cleanCell(req.body?.name) || 'Bộ tiêu chí nhập từ Excel',
      description: 'Nhập nhanh từ Excel',
      criteria,
      adminId: req.user?._id || req.user?.id,
    });
    await logAuditAction({ actor: req.user, action: AUDIT_ACTIONS.CREATE_CATALOG, targetEntity: AUDIT_ENTITIES.EVALUATION_RUBRICS, targetId: rubric._id, newValues: { importedCriteria: criteria.length, name: rubric.name }, req });
    return res.status(201).json({ success: true, message: `Đã tạo bộ tiêu chí với ${criteria.length} tiêu chí (tổng 100 điểm).`, data: { rubricId: rubric._id, created: criteria.length } });
  } catch (e) { next(e); }
}

// ---------------------------------------------------------------------------
// 4) PHÂN CÔNG CỐ VẤN / GIÁM KHẢO HÀNG LOẠT
// ---------------------------------------------------------------------------
const assignmentFieldMap = { projectCode: ['Mã dự án', 'Ma du an', 'projectCode'], email: ['Email Giảng viên/Giám khảo', 'Email', 'email'], role: ['Vai trò phân công', 'Vai tro', 'role'] };

function normalizeAssignRole(v) {
  const s = importer.cleanCell(v).toLowerCase();
  if (s.includes('cố vấn') || s.includes('co van') || s.includes('mentor')) return 'MENTOR';
  if (s.includes('giám khảo') || s.includes('giam khao') || s.includes('judge')) return 'JUDGE';
  return null;
}

async function assignmentImportTemplate(req, res, next) {
  try {
    const { workbook, filename } = await importer.buildImportTemplate({
      filename: 'Mau_nhap_phan_cong_hoi_dong.xlsx',
      title: 'BIỂU MẪU NHẬP PHÂN CÔNG CỐ VẤN / GIÁM KHẢO',
      columns: [
        { label: 'Mã dự án', required: true, width: 20 },
        { label: 'Email Giảng viên/Giám khảo', required: true, width: 34 },
        { label: 'Vai trò phân công (Cố vấn / Giám khảo)', required: true, width: 30 },
      ],
      samples: [['CTUT-2026-001', 'gv1@ctuet.edu.vn', 'Cố vấn'], ['CTUT-2026-001', 'gk1@ctuet.edu.vn', 'Giám khảo']],
      guideLines: [
        '1. Cột "Vai trò phân công" chỉ nhận: Cố vấn hoặc Giám khảo.',
        '2. Mã dự án và Email tài khoản phải tồn tại trong hệ thống.',
        '3. Hệ thống chặn phân công trùng và xung đột Cố vấn/Giám khảo cùng dự án.',
      ],
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    return workbook.xlsx.write(res);
  } catch (e) { next(e); }
}

async function resolveAssignmentContext() {
  const round = await EvaluationRound.findOne({ status: 'OPEN' }).sort({ createdAt: -1 }).lean();
  return round || null;
}

async function assignmentImportPreview(req, res, next) {
  try {
    const rawRows = req.file?.buffer
      ? await importer.readRowsFromBuffer(req.file.buffer, req.file.originalname)
      : (Array.isArray(req.body?.rows) ? req.body.rows.map((r, i) => ({ __rowNumber: i + 1, ...(r.data || r) })) : []);
    const rows = importer.validateRows(rawRows, assignmentFieldMap, () => []);
    const round = await resolveAssignmentContext();
    for (const row of rows) {
      const d = row.data;
      row.assignRole = normalizeAssignRole(d.role);
      if (!d.projectCode) row.errors.push('Thiếu mã dự án (*).');
      if (!d.email) row.errors.push('Thiếu email (*).');
      if (!row.assignRole) row.errors.push('Vai trò phải là "Cố vấn" hoặc "Giám khảo".');
      if (row.assignRole === 'JUDGE' && !round) row.errors.push('Chưa có đợt đánh giá OPEN để phân công Giám khảo.');
      if (!row.errors.length) {
        const project = await Project.findOne({ code: d.projectCode }).select('_id').lean();
        if (!project) row.errors.push('Không tìm thấy dự án với mã này.');
        else row.projectId = project._id.toString();
        const user = await User.findOne({ email: d.email.toLowerCase() }).select('_id role').lean();
        if (!user) row.errors.push('Không tìm thấy tài khoản với email này.');
        else {
          row.userId = user._id.toString();
          const expected = row.assignRole === 'MENTOR' ? USER_ROLES.MENTOR : USER_ROLES.JUDGE;
          if (user.role !== expected) row.errors.push(`Tài khoản không đúng vai trò ${row.assignRole === 'MENTOR' ? 'Cố vấn' : 'Giám khảo'}.`);
        }
      }
      row.valid = row.errors.length === 0;
    }
    return res.status(200).json({ success: true, data: { rows, total: rows.length, valid: rows.filter((r) => r.valid).length, hasOpenRound: !!round } });
  } catch (e) { next(e); }
}

async function assignmentImportCommit(req, res, next) {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const round = await resolveAssignmentContext();
    let created = 0; let skipped = 0;
    const errors = [];
    const seen = new Set();
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const d = row.data || row;
      const assignRole = row.assignRole || normalizeAssignRole(d.role);
      const projectCode = importer.cleanCell(d.projectCode);
      const email = importer.cleanCell(d.email).toLowerCase();
      const key = `${projectCode}|${email}|${assignRole}`;
      try {
        if (seen.has(key)) { skipped += 1; errors.push({ row: i + 1, reason: 'Dòng trùng lặp trong tệp.' }); continue; }
        seen.add(key);
        const project = await Project.findOne({ code: projectCode }).select('_id').lean();
        const user = await User.findOne({ email }).select('_id role').lean();
        if (!project || !user) throw new Error('Dự án hoặc tài khoản không tồn tại.');
        if (assignRole === 'MENTOR') {
          await mentorService.assignMentorToProject({ projectId: project._id.toString(), mentorId: user._id.toString(), adminId: req.user?._id || req.user?.id });
        } else if (assignRole === 'JUDGE') {
          if (!round) throw new Error('Chưa có đợt đánh giá OPEN.');
          await adminEvaluationService.assignJudgeToProject({ adminUser: req.user, evaluationRoundId: round._id.toString(), projectId: project._id.toString(), evaluatorId: user._id.toString(), req });
        } else {
          throw new Error('Vai trò không hợp lệ.');
        }
        created += 1;
      } catch (err) { skipped += 1; errors.push({ row: i + 1, reason: err.message }); }
    }
    if (created > 0) {
      await logAuditAction({ actor: req.user, action: AUDIT_ACTIONS.UPDATE_MENTOR_STATUS, targetEntity: AUDIT_ENTITIES.MENTOR_ASSIGNMENTS, targetId: null, newValues: { importedAssignments: created, skipped }, req });
    }
    return res.status(201).json({ success: true, message: `Đã phân công ${created} dòng${skipped ? `, bỏ qua ${skipped}` : ''}.`, data: { created, skipped, errors } });
  } catch (e) { next(e); }
}

module.exports = {
  catalogImportTemplate, catalogImportPreview, catalogImportCommit,
  rubricImportTemplate, rubricImportPreview, rubricImportCommit,
  assignmentImportTemplate, assignmentImportPreview, assignmentImportCommit,
};