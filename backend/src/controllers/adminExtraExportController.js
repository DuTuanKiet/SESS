const CatalogItem = require('../models/CatalogItem');
const Project = require('../models/Project');
const ProjectVote = require('../models/ProjectVote');
const ContactMessage = require('../models/ContactMessage');
const Appeal = require('../models/Appeal');
const HumanEvaluation = require('../models/HumanEvaluation');
const JudgingCouncil = require('../models/JudgingCouncil');
const News = require('../models/News');
const Competition = require('../models/Competition');
const User = require('../models/User');
const {
  buildReportWorkbook,
  sendWorkbook,
  localize,
  fmtDate,
  fmtDateTime,
  buildFilterSubtitle,
  buildExportFilename,
  CONTACT_STATUS_LABELS,
  APPEAL_STATUS_LABELS,
} = require('../utils/excelFormatter');
const {
  humanizeEnum,
  STATUS_LABELS,
  NEWS_CATEGORY_LABELS,
  formatPersonRef,
} = require('../utils/excelHumanizer');

const CATALOG_LABELS = {
  FACULTY: 'KHOA / ĐƠN VỊ',
  PROJECT_CATEGORY: 'LOẠI DỰ ÁN',
  EVIDENCE_TYPE: 'LOẠI MINH CHỨNG',
};

// Danh mục Khoa & Lĩnh vực
async function handleExportCatalogExcel(req, res, next) {
  try {
    const { type = 'FACULTY', keyword, status } = req.query;
    const typeUpper = String(type).toUpperCase();
    const q = { type: typeUpper };
    if (keyword) q.$or = [
      { name: { $regex: keyword, $options: 'i' } },
      { code: { $regex: keyword, $options: 'i' } },
    ];
    if (status && status !== 'ALL') q.status = status;
    const items = await CatalogItem.find(q).sort({ displayOrder: 1, name: 1 }).lean();
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Mã', key: 'code', align: 'center' },
      { header: 'Tên', key: 'name', align: 'left' },
      { header: 'Mô tả', key: 'description', align: 'left' },
    ];
    const rows = items.map((it, idx) => ({
      stt: idx + 1,
      code: it.code || '',
      name: it.name || '',
      description: it.description || '',
    }));
    const title = `DANH MỤC ${CATALOG_LABELS[typeUpper] || typeUpper}`;
    const filename = buildExportFilename('Danh_muc', typeUpper);
    const subtitle = buildFilterSubtitle(req.query, items.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Danh mục',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Thống kê bình chọn cộng đồng
async function handleExportVotingExcel(req, res, next) {
  try {
    const { campaignId, keyword, status } = req.query;
    const match = {};
    if (campaignId) match.campaignId = campaignId;
    if (status && status !== 'ALL') match.status = status;
    const projects = await Project.find({}).select('code title').lean();
    const codeMap = new Map(projects.map((p) => [p._id.toString(), p]));
    const grouped = await ProjectVote.aggregate([
      ...(campaignId ? [{ $match: { campaignId: require('mongoose').Types.ObjectId(campaignId) } }] : []),
      { $group: { _id: '$projectId', votes: { $sum: 1 } } },
      { $sort: { votes: -1 } },
    ]);
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Mã dự án', key: 'code', align: 'center' },
      { header: 'Tên dự án', key: 'title', align: 'left' },
      { header: 'Số phiếu', key: 'votes', align: 'right', numFmt: '#,##0' },
    ];
    const rows = grouped.map((g, idx) => {
      const p = codeMap.get(g._id.toString());
      return {
        stt: idx + 1,
        code: p?.code || '',
        title: p?.title || '',
        votes: g.votes,
      };
    });
    const title = 'THỐNG KÊ BÌNH CHỌN CỘNG ĐỒNG';
    const filename = buildExportFilename('Thong_ke_binh_chon');
    const subtitle = buildFilterSubtitle(req.query, rows.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Bình chọn',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Hộp thư liên hệ
async function handleExportContactsExcel(req, res, next) {
  try {
    const { status, keyword, search } = req.query;
    const q = {};
    if (status && status !== 'ALL') q.status = status;
    const searchTerm = keyword || search;
    if (searchTerm) q.$or = [
      { fullName: { $regex: searchTerm, $options: 'i' } },
      { email: { $regex: searchTerm, $options: 'i' } },
      { subject: { $regex: searchTerm, $options: 'i' } },
      { message: { $regex: searchTerm, $options: 'i' } },
    ];
    const messages = await ContactMessage.find(q).sort({ createdAt: -1 }).lean();
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Họ tên', key: 'fullName', align: 'left' },
      { header: 'Email', key: 'email', align: 'left' },
      { header: 'Tiêu đề', key: 'subject', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, CONTACT_STATUS_LABELS) },
      { header: 'Ngày gửi', key: 'createdAt', align: 'center' },
    ];
    const rows = messages.map((m, idx) => ({
      stt: idx + 1,
      fullName: m.fullName || '',
      email: m.email || '',
      subject: m.subject || '',
      status: m.status || '',
      createdAt: fmtDateTime(m.createdAt),
    }));
    const title = 'HỘP THƯ LIÊN HỆ';
    const filename = buildExportFilename('Hop_thu_lien_he');
    const subtitle = buildFilterSubtitle(req.query, messages.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Hộp thư',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Phúc khảo
async function handleExportAppealsExcel(req, res, next) {
  try {
    const { status, keyword, competitionId, campaignId } = req.query;
    const q = {};
    if (status && status !== 'ALL') q.status = status;
    if (competitionId) q.competitionId = competitionId;
    if (campaignId) q.campaignId = campaignId;
    if (keyword) q.$or = [
      { applicantName: { $regex: keyword, $options: 'i' } },
      { fullName: { $regex: keyword, $options: 'i' } },
      { email: { $regex: keyword, $options: 'i' } },
      { reason: { $regex: keyword, $options: 'i' } },
      { content: { $regex: keyword, $options: 'i' } },
    ];
    const appeals = await Appeal.find(q).sort({ createdAt: -1 }).lean();
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Người gửi', key: 'applicant', align: 'left' },
      { header: 'Nội dung', key: 'reason', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, APPEAL_STATUS_LABELS) },
      { header: 'Ngày gửi', key: 'createdAt', align: 'center' },
    ];
    const rows = appeals.map((a, idx) => ({
      stt: idx + 1,
      applicant: a.applicantName || a.fullName || a.email || '',
      reason: a.reason || a.content || '',
      status: a.status || '',
      createdAt: fmtDate(a.createdAt),
    }));
    const title = 'DANH SÁCH PHÚC KHẢO';
    const filename = buildExportFilename('Danh_sach_phuc_khao');
    const subtitle = buildFilterSubtitle(req.query, appeals.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Phúc khảo',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Bảng tổng hợp điểm & kết quả
async function handleExportResultsExcel(req, res, next) {
  try {
    const { competitionId, keyword, status } = req.query;
    const projQ = competitionId ? { competitionId } : {};
    if (keyword) projQ.$or = [
      { code: { $regex: keyword, $options: 'i' } },
      { title: { $regex: keyword, $options: 'i' } },
      { name: { $regex: keyword, $options: 'i' } },
    ];
    if (status && status !== 'ALL') projQ.status = status;
    const projects = await Project.find(projQ).select('code title').lean();
    const projectIds = projects.map(p => p._id);
    const codeMap = new Map(projects.map((p) => [p._id.toString(), p]));
    const evals = await HumanEvaluation.find({ 
      status: 'SUBMITTED',
      projectId: { $in: projectIds }
    })
      .select('projectId evaluatorId totalScore')
      .populate('evaluatorId', 'fullName')
      .lean();
    const byProject = new Map();
    evals.forEach((e) => {
      const pid = e.projectId?.toString?.() || e.projectId;
      if (!byProject.has(pid)) byProject.set(pid, []);
      byProject.get(pid).push(e);
    });
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Mã dự án', key: 'code', align: 'center' },
      { header: 'Tên dự án', key: 'title', align: 'left' },
      { header: 'Số phiếu chấm', key: 'count', align: 'right', numFmt: '#,##0' },
      { header: 'Điểm TB', key: 'avg', align: 'right', numFmt: '#,##0.00' },
    ];
    const rows = [];
    let idx = 0;
    byProject.forEach((list, pid) => {
      const p = codeMap.get(pid);
      const avg = list.reduce((s, e) => s + (e.totalScore || 0), 0) / list.length;
      idx += 1;
      rows.push({
        stt: idx,
        code: p?.code || '',
        title: p?.title || '',
        count: list.length,
        avg: Math.round(avg * 100) / 100,
      });
    });
    const title = 'BẢNG TỔNG HỢP ĐIỂM & KẾT QUẢ CUỘC THI';
    const filename = buildExportFilename('Bang_tong_hop_diem');
    const subtitle = buildFilterSubtitle(req.query, rows.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Kết quả',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Hội đồng giám khảo / Phân công chấm
async function handleExportJudgeAssignmentsExcel(req, res, next) {
  try {
    const { status, keyword } = req.query;
    const competitionId = req.query.competitionId || req.query.councilCompetitionId;
    const roundKey = req.query.roundKey || req.query.evaluationRoundId;
    const q = {};
    if (status && status !== 'ALL') q.status = status;
    if (competitionId) q.competitionId = competitionId;
    if (roundKey && roundKey !== 'all') {
      const parts = String(roundKey).split(':');
      if (parts.length === 2) {
        const [roundCompetitionId, roundNumber] = parts;
        if (roundCompetitionId) q.competitionId = roundCompetitionId;
        if (roundNumber && !Number.isNaN(Number(roundNumber))) q.roundNumber = Number(roundNumber);
      }
    }
    if (keyword) q.$or = [
      { name: { $regex: keyword, $options: 'i' } },
      { decisionNumber: { $regex: keyword, $options: 'i' } },
    ];
    const councils = await JudgingCouncil.find(q)
      .populate('competitionId', 'name code')
      .sort({ createdAt: -1 })
      .lean();

    const emails = new Set();
    for (const c of councils) {
      if (c.chairEmail) emails.add(c.chairEmail);
      if (c.secretaryEmail) emails.add(c.secretaryEmail);
      for (const e of (c.memberEmails || [])) if (e) emails.add(e);
    }
    const users = await User.find({ email: { $in: [...emails] } }).select('fullName email').lean();
    const personByEmail = new Map(users.map((u) => [u.email, u]));

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Tên hội đồng', key: 'name', align: 'left' },
      { header: 'Số quyết định', key: 'decisionNumber', align: 'center' },
      { header: 'Cuộc thi', key: 'competition', align: 'left' },
      { header: 'Vòng thi', key: 'roundNumber', align: 'center' },
      { header: 'Chủ tịch', key: 'chair', align: 'left' },
      { header: 'Thư ký', key: 'secretary', align: 'left' },
      { header: 'Thành viên', key: 'members', align: 'left' },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => humanizeEnum(v, STATUS_LABELS, 'Hoạt động') },
      { header: 'Ghi chú', key: 'note', align: 'left' },
      { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
    ];
    const rows = councils.map((c, idx) => ({
      stt: idx + 1,
      name: c.name || '',
      decisionNumber: c.decisionNumber || '',
      competition: c.competitionId?.name || c.competitionId?.code || '',
      roundNumber: c.roundNumber || '',
      chair: formatPersonRef(personByEmail.get(c.chairEmail) || { email: c.chairEmail }) || '',
      secretary: formatPersonRef(personByEmail.get(c.secretaryEmail) || { email: c.secretaryEmail }) || '',
      members: (Array.isArray(c.memberEmails) ? c.memberEmails : [])
        .map((e) => formatPersonRef(personByEmail.get(e) || { email: e }) || e)
        .join(', '),
      status: humanizeEnum(c.status, STATUS_LABELS, 'Hoạt động'),
      note: c.note || '',
      createdAt: fmtDate(c.createdAt),
    }));
    const title = 'DANH SÁCH BAN GIÁM KHẢO / PHÂN CÔNG CHẤM';
    const filename = buildExportFilename('Ban_giam_khao_phan_cong');
    const subtitle = buildFilterSubtitle(req.query, councils.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Ban giám khảo',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

// Tin tức & Thông báo
async function handleExportNewsExcel(req, res, next) {
  try {
    const { keyword, search, category, status } = req.query;
    const q = {};
    const searchTerm = keyword || search;
    if (searchTerm) q.$or = [
      { title: { $regex: searchTerm, $options: 'i' } },
      { slug: { $regex: searchTerm, $options: 'i' } },
      { summary: { $regex: searchTerm, $options: 'i' } },
      { content: { $regex: searchTerm, $options: 'i' } },
    ];
    if (category && category !== 'ALL') q.category = category;
    if (status && status !== 'ALL') q.isPublished = status === 'PUBLISHED';
    const items = await News.find(q).sort({ publishedAt: -1, createdAt: -1 }).lean();
    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Tiêu đề', key: 'title', align: 'left' },
      { header: 'Thể loại', key: 'category', align: 'left', map: (v) => humanizeEnum(v, NEWS_CATEGORY_LABELS) },
      { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => v ? 'Đang công khai' : 'Bản nháp' },
      { header: 'Slug', key: 'slug', align: 'left' },
      { header: 'Ngày đăng', key: 'publishedAt', align: 'center' },
      { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
    ];
    const rows = items.map((n, idx) => ({
      stt: idx + 1,
      title: n.title || '',
      category: n.category || '',
      status: n.isPublished,
      slug: n.slug || '',
      publishedAt: fmtDateTime(n.publishedAt),
      createdAt: fmtDateTime(n.createdAt),
    }));
    const title = 'DANH SÁCH TIN TỨC & THÔNG BÁO';
    const filename = buildExportFilename('Tin_tuc_Thong_bao');
    const subtitle = buildFilterSubtitle(req.query, items.length);
    const workbook = buildReportWorkbook({
      sheetName: 'Tin tức',
      title,
      meta: subtitle,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, filename);
  } catch (e) { next(e); }
}

module.exports = {
  handleExportCatalogExcel,
  handleExportVotingExcel,
  handleExportContactsExcel,
  handleExportAppealsExcel,
  handleExportResultsExcel,
  handleExportJudgeAssignmentsExcel,
  handleExportNewsExcel,
};