const CatalogItem = require('../models/CatalogItem');
const Project = require('../models/Project');
const ProjectVote = require('../models/ProjectVote');
const ContactMessage = require('../models/ContactMessage');
const Appeal = require('../models/Appeal');
const HumanEvaluation = require('../models/HumanEvaluation');
const {
  buildReportWorkbook,
  sendWorkbook,
  localize,
  fmtDate,
  fmtDateTime,
  CONTACT_STATUS_LABELS,
  APPEAL_STATUS_LABELS,
} = require('../utils/excelFormatter');

const CATALOG_LABELS = {
  FACULTY: 'KHOA / ĐƠN VỊ',
  PROJECT_CATEGORY: 'LOẠI DỰ ÁN',
  EVIDENCE_TYPE: 'LOẠI MINH CHỨNG',
};

// Danh mục Khoa & Lĩnh vực
async function handleExportCatalogExcel(req, res, next) {
  try {
    const type = String(req.query.type || 'FACULTY').toUpperCase();
    const items = await CatalogItem.find({ type }).sort({ displayOrder: 1, name: 1 }).lean();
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
    const workbook = buildReportWorkbook({
      sheetName: 'Danh mục',
      title: `DANH MỤC ${CATALOG_LABELS[type] || type}`,
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, `Danh_muc_${type}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Thống kê bình chọn cộng đồng
async function handleExportVotingExcel(req, res, next) {
  try {
    const { campaignId } = req.query;
    const match = {};
    if (campaignId) match.campaignId = campaignId;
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
    const workbook = buildReportWorkbook({
      sheetName: 'Bình chọn',
      title: 'THỐNG KÊ BÌNH CHỌN CỘNG ĐỒNG',
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, `Thong_ke_binh_chon_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Hộp thư liên hệ
async function handleExportContactsExcel(req, res, next) {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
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
    const workbook = buildReportWorkbook({
      sheetName: 'Hộp thư',
      title: 'HỘP THƯ LIÊN HỆ',
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, `Hop_thu_lien_he_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Phúc khảo
async function handleExportAppealsExcel(req, res, next) {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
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
    const workbook = buildReportWorkbook({
      sheetName: 'Phúc khảo',
      title: 'DANH SÁCH PHÚC KHẢO',
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, `Danh_sach_phuc_khao_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Bảng tổng hợp điểm & kết quả
async function handleExportResultsExcel(req, res, next) {
  try {
    const { competitionId } = req.query;
    const projQ = competitionId ? { competitionId } : {};
    const projects = await Project.find(projQ).select('code title').lean();
    const codeMap = new Map(projects.map((p) => [p._id.toString(), p]));
    const evals = await HumanEvaluation.find({ status: 'SUBMITTED' })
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
    const workbook = buildReportWorkbook({
      sheetName: 'Kết quả',
      title: 'BẢNG TỔNG HỢP ĐIỂM & KẾT QUẢ CUỘC THI',
      columns,
      rows,
    });
    return sendWorkbook(res, workbook, `Bang_tong_hop_diem_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

module.exports = {
  handleExportCatalogExcel,
  handleExportVotingExcel,
  handleExportContactsExcel,
  handleExportAppealsExcel,
  handleExportResultsExcel,
};