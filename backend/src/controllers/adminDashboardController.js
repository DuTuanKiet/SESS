const adminDashboardService = require('../services/adminDashboardService');
const projectService = require('../services/projectService');
const AuditLog = require('../models/AuditLog');
const EmailLog = require('../models/EmailLog');
const ProjectMilestone = require('../models/ProjectMilestone');
const ProjectVote = require('../models/ProjectVote');
const User = require('../models/User');
const Project = require('../models/Project');
const { z } = require('zod');
const { buildPagination } = require('../utils/pagination');
const {
  applyOfficialHeader,
  styleTableAndAutoFit,
  applyOfficialFooter,
  applyA4PrintSetup,
  createWorkbook,
  sendWorkbook,
} = require('../utils/ctutExcelBuilder');

const awardSchema = z.object({
  rank: z.string().trim().max(100).optional().default(''),
  prizeName: z.string().trim().max(200).optional().default(''),
  cashAmount: z.number().min(0).nullable().optional(),
  certificateCode: z.string().trim().max(120).optional().default(''),
  awardedAt: z.string().optional().nullable(),
  decisionNumber: z.string().trim().max(120).optional().default(''),
});

async function handleDashboardSummary(req, res, next) {
  try {
    const data = await adminDashboardService.getSummary();
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleAuditLogs(req, res, next) {
  try {
    const { page = 1, limit = 20, action, targetEntity, targetId, actorId, actorRole, dateFrom, dateTo, severity } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (targetId) q.targetId = targetId;
    if (actorId) q.actorId = actorId;
    if (actorRole) q.actorRole = actorRole;
    if (severity) q.severity = severity;
    if (dateFrom || dateTo) {
      q.timestamp = {};
      if (dateFrom) q.timestamp.$gte = new Date(dateFrom);
      if (dateTo) q.timestamp.$lte = new Date(dateTo);
    }
    const [items, total] = await Promise.all([
      AuditLog.find(q).sort({ timestamp: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('actorId', 'fullName email role').lean(),
      AuditLog.countDocuments(q),
    ]);
    res.json({ success: true, data: { items, pagination: buildPagination({ page, limit, total }) } });
  } catch (e) { next(e); }
}

/** Xuất file CSV lịch sử kiểm toán theo bộ lọc */
async function handleExportAuditLogs(req, res, next) {
  try {
    const { action, targetEntity, actorId, actorRole, dateFrom, dateTo, severity } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (actorId) q.actorId = actorId;
    if (actorRole) q.actorRole = actorRole;
    if (severity) q.severity = severity;
    if (dateFrom || dateTo) {
      q.timestamp = {};
      if (dateFrom) q.timestamp.$gte = new Date(dateFrom);
      if (dateTo) q.timestamp.$lte = new Date(dateTo);
    }
    const items = await AuditLog.find(q).sort({ timestamp: -1, createdAt: -1 }).populate('actorId', 'fullName email role').lean();

    const header = ['timestamp', 'action', 'targetEntity', 'targetId', 'actorId', 'actorEmail', 'actorRole', 'severity', 'reason', 'ipAddress', 'requestId'];
    const escape = (v) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      // Chống CSV Formula Injection: nếu giá trị bắt đầu bằng ký tự công thức (=, +, -, @, tab, CR)
      // thì thêm dấu nháy đơn ở đầu để Workbook/Excel coi là text thay vì công thức.
      const needsFormulaPrefix = /^(=|\+|-|@|\t|\r)/.test(s);
      const body = s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
      return needsFormulaPrefix ? `'${body}` : body;
    };
    const rows = [header.join(',')];
    for (const it of items) {
      rows.push([
        escape(it.timestamp),
        escape(it.action),
        escape(it.targetEntity),
        escape(it.targetId),
        escape(it.actorId?._id ?? it.actorId),
        escape(it.actorEmail),
        escape(it.actorRole),
        escape(it.severity),
        escape(it.reason),
        escape(it.ipAddress),
        escape(it.requestId),
      ].join(','));
    }
    const csv = `${rows.join('\n')}\n`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csv);
  } catch (e) { next(e); }
}

/** Giám sát EmailLog (phân trang + lọc) */
async function handleListEmailLogs(req, res, next) {
  try {
    const { page = 1, limit = 20, status, recipient, projectId } = req.query;
    const q = {};
    if (status) q.status = status;
    if (recipient) q.recipients = new RegExp(String(recipient).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (projectId) q.projectId = projectId;
    const [items, total] = await Promise.all([
      EmailLog.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      EmailLog.countDocuments(q),
    ]);
    res.json({ success: true, data: { items, pagination: buildPagination({ page, limit, total }) } });
  } catch (e) { next(e); }
}

/** Danh sách tất cả Milestone (Admin) */
async function handleListMilestones(req, res, next) {
  try {
    const { page = 1, limit = 100, projectId, status } = req.query;
    const q = {};
    if (projectId) q.projectId = projectId;
    if (status) q.status = status;
    const [items, total] = await Promise.all([
      ProjectMilestone.find(q)
        .populate('projectId', 'code title name status')
        .populate('createdBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProjectMilestone.countDocuments(q),
    ]);
    res.json({ success: true, data: { items, pagination: buildPagination({ page, limit, total }) } });
  } catch (e) { next(e); }
}

/** Danh sách tất cả Vote (Admin) */
async function handleListVotes(req, res, next) {
  try {
    const { page = 1, limit = 100, projectId, campaignId } = req.query;
    const q = {};
    if (projectId) q.projectId = projectId;
    if (campaignId) {
      const VotingCampaign = require('../models/VotingCampaign');
      const campaign = await VotingCampaign.findById(campaignId).lean();
      if (campaign?.projectIds) q.projectId = { $in: campaign.projectIds };
    }
    const [items, total] = await Promise.all([
      ProjectVote.find(q)
        .populate('projectId', 'code title name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProjectVote.countDocuments(q),
    ]);
    res.json({ success: true, data: { items, pagination: buildPagination({ page, limit, total }) } });
  } catch (e) { next(e); }
}

async function handleListUsers(req, res, next) {
  try {
    const data = await adminDashboardService.listUsers(req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleListProjects(req, res, next) {
  try {
    const data = await adminDashboardService.listProjects(req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleListMemberChangeRequests(req, res, next) {
  try {
    const data = await adminDashboardService.listMemberChangeRequests(req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleSetProjectAward(req, res, next) {
  try {
    const payload = awardSchema.parse(req.body || {});
    const data = await projectService.setProjectAward(req.params.id, payload, req.user, req);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

async function handleExportUsersExcel(req, res, next) {
  try {
    const { role, status, faculty, keyword } = req.query;
    const q = {};
    if (role) q.role = role;
    if (status) q.status = status;
    if (faculty) q.faculty = faculty;
    if (keyword) q.$or = [
      { fullName: { $regex: keyword, $options: 'i' } },
      { email: { $regex: keyword, $options: 'i' } },
      { studentId: { $regex: keyword, $options: 'i' } },
    ];
    const users = await User.find(q).select('fullName email role studentId faculty className status createdAt').lean();

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet('Danh sách tài khoản');

    const totalCols = 8;
    const title = 'DANH SÁCH TÀI KHOẢN HỆ THỐNG';
    const subtitle = 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ';
    const metaLines = [`Đơn vị: Trường Đại học Kỹ thuật - Công nghệ Cần Thơ`, `Thời gian xuất: ${new Date().toLocaleString('vi-VN')}`];

    const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

    const colConfigs = [
      { width: 8, align: 'center' },
      { width: 30, align: 'left' },
      { width: 35, align: 'left' },
      { width: 15, align: 'center' },
      { width: 18, align: 'center' },
      { width: 20, align: 'left' },
      { width: 18, align: 'center' },
      { width: 20, align: 'center' },
    ];

    const headerRowIdx = headerEndRow;
    const headers = ['TT', 'Họ và tên', 'Email', 'Vai trò', 'Mã SV/CB', 'Khoa/Lớp', 'Trạng thái', 'Ngày tạo'];
    headers.forEach((h, i) => {
      sheet.getCell(headerRowIdx, i + 1).value = h;
    });

    let currentRow = headerRowIdx + 1;
    users.forEach((u, idx) => {
      sheet.getCell(currentRow, 1).value = idx + 1;
      sheet.getCell(currentRow, 2).value = u.fullName || '';
      sheet.getCell(currentRow, 3).value = u.email || '';
      sheet.getCell(currentRow, 4).value = u.role || '';
      sheet.getCell(currentRow, 5).value = u.studentId || '';
      sheet.getCell(currentRow, 6).value = `${u.faculty || ''} ${u.className || ''}`.trim();
      sheet.getCell(currentRow, 7).value = u.status || '';
      sheet.getCell(currentRow, 8).value = u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '';
      currentRow++;
    });

    const endDataRow = currentRow - 1;
    styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow: headerRowIdx + 1, endDataRow, colConfigs });
    applyA4PrintSetup(sheet, { orientation: 'landscape' });

    const filename = `Danh_sach_tai_khoan_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportProjectsExcel(req, res, next) {
  try {
    const { status, competitionId, keyword, page = 1, limit = 10000 } = req.query;
    const q = {};
    if (status) q.status = status;
    if (competitionId) q.competitionId = competitionId;
    if (keyword) q.$or = [
      { code: { $regex: keyword, $options: 'i' } },
      { title: { $regex: keyword, $options: 'i' } },
      { name: { $regex: keyword, $options: 'i' } },
    ];
    const projects = await Project.find(q)
      .populate('ownerId', 'fullName email studentId')
      .populate('competitionId', 'name code')
      .populate('advisorInfo.fullName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet('Danh sách hồ sơ dự án');

    const totalCols = 10;
    const title = 'DANH SÁCH HỒ SƠ DỰ ÁN';
    const subtitle = 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ';
    const metaLines = [`Đơn vị: Trường Đại học Kỹ thuật - Công nghệ Cần Thơ`, `Thời gian xuất: ${new Date().toLocaleString('vi-VN')}`];

    const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

    const colConfigs = [
      { width: 8, align: 'center' },
      { width: 15, align: 'center' },
      { width: 35, align: 'left' },
      { width: 18, align: 'center' },
      { width: 18, align: 'center' },
      { width: 20, align: 'left' },
      { width: 15, align: 'center' },
      { width: 18, align: 'center' },
      { width: 18, align: 'center' },
      { width: 20, align: 'center' },
    ];

    const headerRowIdx = headerEndRow;
    const headers = ['TT', 'Mã dự án', 'Tên dự án', 'Trạng thái', 'Cuộc thi', 'Trưởng nhóm', 'Mã SV Trưởng nhóm', 'Giảng viên HD', 'Khoa', 'Ngày tạo'];
    headers.forEach((h, i) => {
      sheet.getCell(headerRowIdx, i + 1).value = h;
    });

    let currentRow = headerRowIdx + 1;
    projects.forEach((p, idx) => {
      sheet.getCell(currentRow, 1).value = idx + 1;
      sheet.getCell(currentRow, 2).value = p.code || '';
      sheet.getCell(currentRow, 3).value = p.title || p.name || '';
      sheet.getCell(currentRow, 4).value = p.status || '';
      sheet.getCell(currentRow, 5).value = p.competitionId?.name || p.competitionId?.code || '';
      sheet.getCell(currentRow, 6).value = p.ownerId?.fullName || '';
      sheet.getCell(currentRow, 7).value = p.ownerId?.studentId || '';
      sheet.getCell(currentRow, 8).value = p.advisorInfo?.fullName || '';
      sheet.getCell(currentRow, 9).value = p.faculty || '';
      sheet.getCell(currentRow, 10).value = p.createdAt ? new Date(p.createdAt).toLocaleDateString('vi-VN') : '';
      currentRow++;
    });

    const endDataRow = currentRow - 1;
    styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow: headerRowIdx + 1, endDataRow, colConfigs });
    applyA4PrintSetup(sheet, { orientation: 'landscape' });

    const filename = `Danh_sach_ho_so_du_an_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportAuditLogsExcel(req, res, next) {
  try {
    const { action, targetEntity, actorId, actorRole, dateFrom, dateTo, severity } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (actorId) q.actorId = actorId;
    if (actorRole) q.actorRole = actorRole;
    if (severity) q.severity = severity;
    if (dateFrom || dateTo) {
      q.timestamp = {};
      if (dateFrom) q.timestamp.$gte = new Date(dateFrom);
      if (dateTo) q.timestamp.$lte = new Date(dateTo);
    }
    const items = await AuditLog.find(q).sort({ timestamp: -1, createdAt: -1 }).populate('actorId', 'fullName email role').lean();

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet('Nhật ký kiểm toán');

    const totalCols = 10;
    const title = 'NHẬT KÝ KIỂM TOÁN HỆ THỐNG';
    const subtitle = 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ';
    const metaLines = [`Đơn vị: Trường Đại học Kỹ thuật - Công nghệ Cần Thơ`, `Thời gian xuất: ${new Date().toLocaleString('vi-VN')}`];

    const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

    const colConfigs = [
      { width: 20, align: 'center' },
      { width: 30, align: 'left' },
      { width: 20, align: 'center' },
      { width: 25, align: 'left' },
      { width: 18, align: 'center' },
      { width: 30, align: 'left' },
      { width: 15, align: 'center' },
      { width: 12, align: 'center' },
      { width: 40, align: 'left' },
      { width: 18, align: 'center' },
    ];

    const headerRowIdx = headerEndRow;
    const headers = ['Thời gian', 'Người thực hiện', 'Hành động', 'Đối tượng', 'ID đối tượng', 'Email người thực hiện', 'Vai trò', 'Mức độ', 'Tóm tắt', 'IP'];
    headers.forEach((h, i) => {
      sheet.getCell(headerRowIdx, i + 1).value = h;
    });

    let currentRow = headerRowIdx + 1;
    items.forEach((it, idx) => {
      sheet.getCell(currentRow, 1).value = it.timestamp ? new Date(it.timestamp).toLocaleString('vi-VN') : '';
      sheet.getCell(currentRow, 2).value = it.actorId?.fullName || it.actorId || '';
      sheet.getCell(currentRow, 3).value = it.action || '';
      sheet.getCell(currentRow, 4).value = it.targetEntity || '';
      sheet.getCell(currentRow, 5).value = it.targetId || '';
      sheet.getCell(currentRow, 6).value = it.actorId?.email || '';
      sheet.getCell(currentRow, 7).value = it.actorId?.role || '';
      sheet.getCell(currentRow, 8).value = it.severity || '';
      sheet.getCell(currentRow, 9).value = it.reason || '';
      sheet.getCell(currentRow, 10).value = it.ipAddress || '';
      currentRow++;
    });

    const endDataRow = currentRow - 1;
    styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow: headerRowIdx + 1, endDataRow, colConfigs });
    applyA4PrintSetup(sheet, { orientation: 'landscape' });

    const filename = `Nhat_ky_kiem_toan_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportMentorsExcel(req, res, next) {
  try {
    const { status, faculty, keyword } = req.query;
    const q = { role: 'MENTOR' };
    if (status) q.status = status;
    if (faculty) q.faculty = faculty;
    if (keyword) q.$or = [
      { fullName: { $regex: keyword, $options: 'i' } },
      { email: { $regex: keyword, $options: 'i' } },
      { staffCode: { $regex: keyword, $options: 'i' } },
    ];
    const mentors = await User.find(q).select('fullName email staffCode faculty expertise status createdAt').lean();

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet('Danh sách giảng viên cố vấn');

    const totalCols = 8;
    const title = 'DANH SÁCH GIẢNG VIÊN CỐ VẤN';
    const subtitle = 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ';
    const metaLines = [`Đơn vị: Trường Đại học Kỹ thuật - Công nghệ Cần Thơ`, `Thời gian xuất: ${new Date().toLocaleString('vi-VN')}`];

    const headerEndRow = applyOfficialHeader(sheet, { totalCols, title, subtitle, metaLines });

    const colConfigs = [
      { width: 8, align: 'center' },
      { width: 30, align: 'left' },
      { width: 18, align: 'center' },
      { width: 35, align: 'left' },
      { width: 20, align: 'left' },
      { width: 40, align: 'left' },
      { width: 18, align: 'center' },
      { width: 20, align: 'center' },
    ];

    const headerRowIdx = headerEndRow;
    const headers = ['TT', 'Họ và tên', 'Mã GV', 'Email', 'Khoa/Đơn vị', 'Chuyên môn', 'Trạng thái', 'Ngày tạo'];
    headers.forEach((h, i) => {
      sheet.getCell(headerRowIdx, i + 1).value = h;
    });

    let currentRow = headerRowIdx + 1;
    mentors.forEach((m, idx) => {
      sheet.getCell(currentRow, 1).value = idx + 1;
      sheet.getCell(currentRow, 2).value = m.fullName || '';
      sheet.getCell(currentRow, 3).value = m.staffCode || '';
      sheet.getCell(currentRow, 4).value = m.email || '';
      sheet.getCell(currentRow, 5).value = m.faculty || '';
      sheet.getCell(currentRow, 6).value = Array.isArray(m.expertise) ? m.expertise.join(', ') : (m.expertise || '');
      sheet.getCell(currentRow, 7).value = m.status || '';
      sheet.getCell(currentRow, 8).value = m.createdAt ? new Date(m.createdAt).toLocaleDateString('vi-VN') : '';
      currentRow++;
    });

    const endDataRow = currentRow - 1;
    styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow: headerRowIdx + 1, endDataRow, colConfigs });
    applyA4PrintSetup(sheet, { orientation: 'landscape' });

    const filename = `Danh_sach_giang_vien_co_van_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

module.exports = {
  handleDashboardSummary,
  handleAuditLogs,
  handleExportAuditLogs,
  handleExportAuditLogsExcel,
  handleExportUsersExcel,
  handleExportProjectsExcel,
  handleExportMentorsExcel,
  handleListEmailLogs,
  handleListUsers,
  handleListProjects,
  handleListMemberChangeRequests,
  handleSetProjectAward,
  handleListMilestones,
  handleListVotes,
};