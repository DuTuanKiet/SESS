const adminDashboardService = require('../services/adminDashboardService');
const projectService = require('../services/projectService');
const AuditLog = require('../models/AuditLog');
const EmailLog = require('../models/EmailLog');
const ProjectMilestone = require('../models/ProjectMilestone');
const ProjectVote = require('../models/ProjectVote');
const { z } = require('zod');
const { buildPagination } = require('../utils/pagination');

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
    const { page = 1, limit = 20, action, targetEntity, targetId, actorId, dateFrom, dateTo, severity } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (targetId) q.targetId = targetId;
    if (actorId) q.actorId = actorId;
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
    const { action, targetEntity, actorId, dateFrom, dateTo, severity } = req.query;
    const q = {};
    if (action) q.action = action;
    if (targetEntity) q.targetEntity = targetEntity;
    if (actorId) q.actorId = actorId;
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

module.exports = {
  handleDashboardSummary,
  handleAuditLogs,
  handleExportAuditLogs,
  handleListEmailLogs,
  handleListUsers,
  handleListProjects,
  handleListMemberChangeRequests,
  handleSetProjectAward,
  handleListMilestones,
  handleListVotes,
};