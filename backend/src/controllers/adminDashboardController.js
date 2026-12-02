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
  buildReportWorkbook,
  sendWorkbook,
  localize,
  fmtDate,
  buildFilterSubtitle,
  buildExportFilename,
  ROLE_LABELS,
  USER_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
} = require('../utils/excelFormatter');
const {
  ACTION_LABELS,
  ENTITY_LABELS,
  ROLE_LABELS: ROLE_LABELS_H,
  SEVERITY_LABELS: SEVERITY_LABELS_H,
  humanizeEnum,
  maskIp,
  safeText,
  formatPersonRef,
  maskObjectId,
  fmtDateTimeVN,
} = require('../utils/excelHumanizer');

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
    const { page = 1, limit = 20, action, targetEntity, targetId, actorId, actorRole, dateFrom, dateTo, severity, search } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (targetId) q.targetId = targetId;
    if (actorId) q.actorId = actorId;
    const role = String(actorRole || '').trim().toLowerCase();
    if (role && role !== 'all') q.actorRole = role;
    if (severity) q.severity = severity;
    if (search) {
      q.$or = [
        { actorEmail: { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
      ];
    }
    if (dateFrom || dateTo) {
      q.timestamp = {};
      if (dateFrom) q.timestamp.$gte = new Date(dateFrom);
      if (dateTo) q.timestamp.$lte = new Date(dateTo);
    }
    const [items, total] = await Promise.all([
      AuditLog.find(q).sort({ timestamp: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('actorId', 'fullName email role').lean(),
      AuditLog.countDocuments(q),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCount = await AuditLog.countDocuments({ ...q, timestamp: { $gte: todayStart } });
    const criticalCount = await AuditLog.countDocuments({ ...q, severity: 'CRITICAL' });
    const byRole = await AuditLog.aggregate([
      { $match: { ...q, actorRole: { $in: ['admin', 'student', 'mentor', 'judge', 'teacher'] } } },
      { $group: { _id: '$actorRole', count: { $sum: 1 } } },
    ]);
    const roleMap = { admin: 0, student: 0, mentor: 0, judge: 0 };
    for (const r of byRole) {
      if (roleMap.hasOwnProperty(r._id)) roleMap[r._id] = r.count;
    }

    res.json({ success: true, data: { items, pagination: buildPagination({ page, limit, total }), summary: { total, todayCount, criticalCount, byRole: roleMap } } });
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
    const role = String(actorRole || '').trim().toLowerCase();
    if (role && role !== 'all') q.actorRole = role;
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
      const actor = it.actorId && typeof it.actorId === 'object'
        ? formatPersonRef(it.actorId)
        : (it.actorId || it.actorEmail || '');
      rows.push([
        escape(fmtDateTimeVN(it.timestamp)),
        escape(humanizeEnum(it.action, ACTION_LABELS)),
        escape(humanizeEnum(it.targetEntity, ENTITY_LABELS)),
        escape(maskObjectId(it.targetId)),
        escape(actor),
        escape(it.actorEmail),
        escape(humanizeEnum(it.actorRole, ROLE_LABELS_H)),
        escape(humanizeEnum(it.severity, SEVERITY_LABELS_H)),
        escape(safeText(it.reason)),
        escape(maskIp(it.ipAddress)),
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
    if (role && role !== 'ALL') q.role = String(role).toLowerCase();
    if (status && status !== 'ALL') q.status = status;
    if (faculty && faculty !== 'ALL') q.faculty = faculty;
    if (keyword) q.$or = [
      { fullName: { $regex: keyword, $options: 'i' } },
      { email: { $regex: keyword, $options: 'i' } },
      { studentId: { $regex: keyword, $options: 'i' } },
    ];
    const users = await User.find(q).select('+citizenId +bankAccountNumber +bankBranch +accountHolderName').lean();

    const MAX_EXPORT_ROWS = 50000;
    if (users.length > MAX_EXPORT_ROWS) {
      return res.status(400).json({ success: false, message: `Vượt quá giới hạn export ${MAX_EXPORT_ROWS} dòng` });
    }

    // Gom các key extraFields xuất hiện
    const extraKeys = [...new Set(users.flatMap((u) => Object.keys(u.extraFields || {})))];
    const extraColumns = extraKeys.map((k) => ({
      header: (users.find((u) => u.extraFieldLabels?.[k])?.extraFieldLabels?.[k]) || k,
      key: `extra_${k}`,
      align: 'left',
    }));

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Họ và tên', key: 'fullName', align: 'left' },
      { header: 'Email', key: 'email', align: 'left' },
      { header: 'Vai trò', key: 'role', align: 'center', map: (v) => localize(v, ROLE_LABELS) },
      { header: 'Mã SV/CB', key: 'studentId', align: 'center' },
      { header: 'Khoa/Lớp', key: 'facultyClass', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, USER_STATUS_LABELS) },
      { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
      ...extraColumns,
    ];
    const rows = users.map((u, idx) => {
      const row = {
        stt: idx + 1,
        fullName: u.fullName || '',
        email: u.email || '',
        role: u.role || '',
        studentId: u.studentId || '',
        facultyClass: `${u.faculty || ''} ${u.className || ''}`.trim(),
        status: u.status || '',
        createdAt: fmtDate(u.createdAt),
      };
      extraKeys.forEach((k) => { row[`extra_${k}`] = (u.extraFields || {})[k] ?? ''; });
      return row;
    });

    let title = 'DANH SÁCH TÀI KHOẢN HỆ THỐNG';
    let prefix = 'Tai_khoan';
    const roleLower = role ? String(role).toLowerCase() : '';
    if (roleLower === 'judge') {
      title = 'DANH SÁCH BAN GIÁM KHẢO';
      prefix = 'Ban_giam_khao';
    } else if (roleLower === 'student') {
      title = 'DANH SÁCH SINH VIÊN';
      prefix = 'Sinh_vien';
    } else if (roleLower === 'mentor') {
      title = 'DANH SÁCH GIẢNG VIÊN CỐ VẤN';
      prefix = 'Giang_vien_co_van';
    }
    const filename = buildExportFilename(prefix);
    const subtitle = buildFilterSubtitle(req.query, users.length);

    const workbook = buildReportWorkbook({
      sheetName: 'Danh sách tài khoản',
      title,
      meta: subtitle,
      columns,
      rows,
    });

    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportProjectsExcel(req, res, next) {
  try {
    const { status, competitionId, keyword, category, level, page = 1, limit = 10000 } = req.query;
    const q = {};
    if (status && status !== 'ALL') q.status = status;
    if (competitionId) q.competitionId = competitionId;
    if (keyword) q.$or = [
      { code: { $regex: keyword, $options: 'i' } },
      { title: { $regex: keyword, $options: 'i' } },
      { name: { $regex: keyword, $options: 'i' } },
    ];
    if (category && category !== 'ALL') q.category = category;
    if (level && level !== 'ALL') q.level = level;
    const projects = await Project.find(q)
      .populate('ownerId', 'fullName email studentId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Tra cứu Competition name/code bằng Map từ competitionId
    const competitionIds = [...new Set(projects.map(p => p.competitionId).filter(Boolean))];
    const competitions = await require('../models/Competition').find({ _id: { $in: competitionIds } }).select('name code').lean();
    const compMap = new Map(competitions.map(c => [String(c._id), c]));

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Mã dự án', key: 'code', align: 'center' },
      { header: 'Tên dự án', key: 'title', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, PROJECT_STATUS_LABELS) },
      { header: 'Cuộc thi', key: 'competition', align: 'left' },
      { header: 'Trưởng nhóm', key: 'owner', align: 'left' },
      { header: 'Mã SV Trưởng nhóm', key: 'ownerStudentId', align: 'center' },
      { header: 'Giảng viên HD', key: 'advisor', align: 'left' },
      { header: 'Khoa', key: 'faculty', align: 'left' },
      { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
    ];
    const rows = projects.map((p, idx) => {
      const comp = compMap.get(String(p.competitionId));
      return {
        stt: idx + 1,
        code: p.code || '',
        title: p.title || p.name || '',
        status: p.status || '',
        competition: comp?.name || comp?.code || '',
        owner: p.ownerId?.fullName || '',
        ownerStudentId: p.ownerId?.studentId || '',
        advisor: p.advisorInfo?.fullName || '',
        faculty: p.faculty || '',
        createdAt: fmtDate(p.createdAt),
      };
    });

    const title = 'DANH SÁCH HỒ SƠ DỰ ÁN KHỞI NGHIỆP SINH VIÊN';
    const filename = buildExportFilename('Ho_so_du_an');
    const subtitle = buildFilterSubtitle(req.query, projects.length);

    const workbook = buildReportWorkbook({
      sheetName: 'Danh sách hồ sơ dự án',
      title,
      meta: subtitle,
      columns,
      rows,
    });

    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportAuditLogsExcel(req, res, next) {
  try {
    const { action, targetEntity, actorId, actorRole, dateFrom, dateTo, severity, fromDate, toDate } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (actorId) q.actorId = actorId;
    const role = String(actorRole || '').trim().toLowerCase();
    if (role && role !== 'all') q.actorRole = role;
    if (severity) q.severity = severity;
    const df = dateFrom || fromDate;
    const dt = dateTo || toDate;
    if (df || dt) {
      q.timestamp = {};
      if (df) q.timestamp.$gte = new Date(df);
      if (dt) q.timestamp.$lte = new Date(dt);
    }
    const items = await AuditLog.find(q).sort({ timestamp: -1, createdAt: -1 }).populate('actorId', 'fullName email role').lean();

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Thời gian', key: 'time', align: 'center' },
      { header: 'Người thực hiện', key: 'actor', align: 'left' },
      { header: 'Hành động', key: 'action', align: 'left' },
      { header: 'Đối tượng', key: 'targetEntity', align: 'left' },
      { header: 'ID đối tượng', key: 'targetId', align: 'center' },
      { header: 'Email người thực hiện', key: 'actorEmail', align: 'left' },
      { header: 'Vai trò', key: 'actorRole', align: 'center', map: (v) => humanizeEnum(v, ROLE_LABELS_H) },
      { header: 'Mức độ', key: 'severity', align: 'center', map: (v) => humanizeEnum(v, SEVERITY_LABELS_H) },
      { header: 'Tóm tắt', key: 'reason', align: 'left' },
      { header: 'IP', key: 'ip', align: 'center' },
    ];
    const rows = items.map((it, idx) => {
      const actor = it.actorId && typeof it.actorId === 'object'
        ? formatPersonRef(it.actorId)
        : (it.actorId || it.actorEmail || '');
      return {
        stt: idx + 1,
        time: fmtDateTimeVN(it.timestamp),
        actor,
        action: humanizeEnum(it.action, ACTION_LABELS),
        targetEntity: humanizeEnum(it.targetEntity, ENTITY_LABELS, 'Đối tượng'),
        targetId: maskObjectId(it.targetId) || '',
        actorEmail: it.actorEmail || '',
        actorRole: humanizeEnum(it.actorRole || (it.actorId && it.actorId.role), ROLE_LABELS_H),
        severity: humanizeEnum(it.severity, SEVERITY_LABELS_H),
        reason: safeText(it.reason),
        ip: maskIp(it.ipAddress),
      };
    });

    const title = 'NHẬT KÝ KIỂM TOÁN HỆ THỐNG';
    const filename = buildExportFilename('Nhat_ky_kiem_toan');
    const subtitle = buildFilterSubtitle(req.query, items.length);

    const workbook = buildReportWorkbook({
      sheetName: 'Nhật ký kiểm toán',
      title,
      meta: subtitle,
      columns,
      rows,
    });

    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

async function handleExportMentorsExcel(req, res, next) {
  try {
    const { status, faculty, keyword } = req.query;
    
    // Query từ Mentor join User (role: 'mentor' chữ thường) để lấy đủ staffCode, expertise
    const Mentor = require('../models/Mentor');
    const matchStage = { status: 'ACTIVE' };
    if (status && status !== 'ALL') matchStage.status = status;
    if (faculty && faculty !== 'ALL') matchStage.faculty = faculty;
    if (keyword) {
      matchStage.$or = [
        { fullName: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { expertise: { $regex: keyword, $options: 'i' } },
      ];
    }

    const mentors = await Mentor.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $match: {
          'user.role': 'mentor',
        },
      },
      {
        $project: {
          _id: 1,
          fullName: 1,
          email: 1,
          staffCode: 1,
          faculty: 1,
          expertise: 1,
          status: 1,
          createdAt: 1,
          userRole: '$user.role',
          userCreatedAt: '$user.createdAt',
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Họ và tên', key: 'fullName', align: 'left' },
      { header: 'Mã GV', key: 'staffCode', align: 'center' },
      { header: 'Email', key: 'email', align: 'left' },
      { header: 'Khoa/Đơn vị', key: 'faculty', align: 'left' },
      { header: 'Chuyên môn', key: 'expertise', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, USER_STATUS_LABELS) },
      { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
    ];
    const rows = mentors.map((m, idx) => ({
      stt: idx + 1,
      fullName: m.fullName || '',
      staffCode: m.staffCode || '',
      email: m.email || '',
      faculty: m.faculty || '',
      expertise: Array.isArray(m.expertise) ? m.expertise.join(', ') : (m.expertise || ''),
      status: m.status || '',
      createdAt: fmtDate(m.createdAt),
    }));

    const title = 'DANH SÁCH GIẢNG VIÊN CỐ VẤN';
    const filename = buildExportFilename('Giang_vien_co_van');
    const subtitle = buildFilterSubtitle(req.query, mentors.length);

    const workbook = buildReportWorkbook({
      sheetName: 'Danh sách giảng viên cố vấn',
      title,
      meta: subtitle,
      columns,
      rows,
    });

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