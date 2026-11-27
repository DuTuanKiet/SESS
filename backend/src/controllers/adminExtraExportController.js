const CatalogItem = require('../models/CatalogItem');
const Project = require('../models/Project');
const ProjectVote = require('../models/ProjectVote');
const ContactMessage = require('../models/ContactMessage');
const Appeal = require('../models/Appeal');
const HumanEvaluation = require('../models/HumanEvaluation');
const {
  applyOfficialHeader,
  styleTableAndAutoFit,
  applyA4PrintSetup,
  createWorkbook,
  sendWorkbook,
} = require('../utils/ctutExcelBuilder');

const CATALOG_LABELS = {
  FACULTY: 'KHOA / ĐƠN VỊ',
  PROJECT_CATEGORY: 'LOẠI DỰ ÁN',
  EVIDENCE_TYPE: 'LOẠI MINH CHỨNG',
};
const STATUS_LABELS = { NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', RESOLVED: 'Đã xử lý' };

function baseSheet(workbook, name, { title, subtitle, totalCols, colConfigs, headers }) {
  const sheet = workbook.addWorksheet(name);
  const headerEndRow = applyOfficialHeader(sheet, {
    totalCols,
    title,
    subtitle: subtitle || 'Trường Đại học Kỹ thuật - Công nghệ Cần Thơ',
    metaLines: [`Thời gian xuất: ${new Date().toLocaleString('vi-VN')}`],
  });
  const headerRowIdx = headerEndRow;
  headers.forEach((h, i) => { sheet.getCell(headerRowIdx, i + 1).value = h; });
  return { sheet, headerRowIdx, colConfigs };
}

function finalize(sheet, headerRowIdx, endDataRow, colConfigs, orientation = 'landscape') {
  if (endDataRow >= headerRowIdx + 1) {
    styleTableAndAutoFit(sheet, { headerRowIdx, startDataRow: headerRowIdx + 1, endDataRow, colConfigs });
  }
  applyA4PrintSetup(sheet, { orientation });
}

// Danh mục Khoa & Lĩnh vực
async function handleExportCatalogExcel(req, res, next) {
  try {
    const type = String(req.query.type || 'FACULTY').toUpperCase();
    const items = await CatalogItem.find({ type }).sort({ displayOrder: 1, name: 1 }).lean();
    const workbook = await createWorkbook();
    const colConfigs = [{ width: 8, align: 'center' }, { width: 20, align: 'center' }, { width: 40, align: 'left' }, { width: 50, align: 'left' }];
    const { sheet, headerRowIdx } = baseSheet(workbook, 'Danh mục', {
      title: `DANH MỤC ${CATALOG_LABELS[type] || type}`,
      totalCols: 4,
      colConfigs,
      headers: ['TT', 'Mã', 'Tên', 'Mô tả'],
    });
    let r = headerRowIdx + 1;
    items.forEach((it, idx) => {
      sheet.getCell(r, 1).value = idx + 1;
      sheet.getCell(r, 2).value = it.code || '';
      sheet.getCell(r, 3).value = it.name || '';
      sheet.getCell(r, 4).value = it.description || '';
      r += 1;
    });
    finalize(sheet, headerRowIdx, r - 1, colConfigs);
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
    const workbook = await createWorkbook();
    const colConfigs = [{ width: 8, align: 'center' }, { width: 22, align: 'center' }, { width: 50, align: 'left' }, { width: 16, align: 'center' }];
    const { sheet, headerRowIdx } = baseSheet(workbook, 'Bình chọn', {
      title: 'THỐNG KÊ BÌNH CHỌN CỘNG ĐỒNG',
      totalCols: 4,
      colConfigs,
      headers: ['TT', 'Mã dự án', 'Tên dự án', 'Số phiếu'],
    });
    let r = headerRowIdx + 1;
    grouped.forEach((g, idx) => {
      const p = codeMap.get(g._id.toString());
      sheet.getCell(r, 1).value = idx + 1;
      sheet.getCell(r, 2).value = p?.code || '';
      sheet.getCell(r, 3).value = p?.title || '';
      sheet.getCell(r, 4).value = g.votes;
      r += 1;
    });
    finalize(sheet, headerRowIdx, r - 1, colConfigs);
    return sendWorkbook(res, workbook, `Thong_ke_binh_chon_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Hộp thư liên hệ
async function handleExportContactsExcel(req, res, next) {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
    const messages = await ContactMessage.find(q).sort({ createdAt: -1 }).lean();
    const workbook = await createWorkbook();
    const colConfigs = [{ width: 8, align: 'center' }, { width: 24, align: 'left' }, { width: 30, align: 'left' }, { width: 32, align: 'left' }, { width: 16, align: 'center' }, { width: 20, align: 'center' }];
    const { sheet, headerRowIdx } = baseSheet(workbook, 'Hộp thư', {
      title: 'HỘP THƯ LIÊN HỆ',
      totalCols: 6,
      colConfigs,
      headers: ['TT', 'Họ tên', 'Email', 'Tiêu đề', 'Trạng thái', 'Ngày gửi'],
    });
    let r = headerRowIdx + 1;
    messages.forEach((m, idx) => {
      sheet.getCell(r, 1).value = idx + 1;
      sheet.getCell(r, 2).value = m.fullName || '';
      sheet.getCell(r, 3).value = m.email || '';
      sheet.getCell(r, 4).value = m.subject || '';
      sheet.getCell(r, 5).value = STATUS_LABELS[m.status] || m.status || '';
      sheet.getCell(r, 6).value = m.createdAt ? new Date(m.createdAt).toLocaleString('vi-VN') : '';
      r += 1;
    });
    finalize(sheet, headerRowIdx, r - 1, colConfigs);
    return sendWorkbook(res, workbook, `Hop_thu_lien_he_${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (e) { next(e); }
}

// Phúc khảo
async function handleExportAppealsExcel(req, res, next) {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
    const appeals = await Appeal.find(q).sort({ createdAt: -1 }).lean();
    const workbook = await createWorkbook();
    const colConfigs = [{ width: 8, align: 'center' }, { width: 30, align: 'left' }, { width: 40, align: 'left' }, { width: 16, align: 'center' }, { width: 20, align: 'center' }];
    const { sheet, headerRowIdx } = baseSheet(workbook, 'Phúc khảo', {
      title: 'DANH SÁCH PHÚC KHẢO',
      totalCols: 5,
      colConfigs,
      headers: ['TT', 'Người gửi', 'Nội dung', 'Trạng thái', 'Ngày gửi'],
    });
    let r = headerRowIdx + 1;
    appeals.forEach((a, idx) => {
      sheet.getCell(r, 1).value = idx + 1;
      sheet.getCell(r, 2).value = a.applicantName || a.fullName || a.email || '';
      sheet.getCell(r, 3).value = a.reason || a.content || '';
      sheet.getCell(r, 4).value = a.status || '';
      sheet.getCell(r, 5).value = a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : '';
      r += 1;
    });
    finalize(sheet, headerRowIdx, r - 1, colConfigs);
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
    const workbook = await createWorkbook();
    const colConfigs = [{ width: 8, align: 'center' }, { width: 22, align: 'center' }, { width: 44, align: 'left' }, { width: 16, align: 'center' }, { width: 16, align: 'center' }];
    const { sheet, headerRowIdx } = baseSheet(workbook, 'Kết quả', {
      title: 'BẢNG TỔNG HỢP ĐIỂM & KẾT QUẢ CUỘC THI',
      totalCols: 5,
      colConfigs,
      headers: ['TT', 'Mã dự án', 'Tên dự án', 'Số phiếu chấm', 'Điểm TB'],
    });
    let r = headerRowIdx + 1;
    let idx = 0;
    byProject.forEach((list, pid) => {
      const p = codeMap.get(pid);
      const avg = list.reduce((s, e) => s + (e.totalScore || 0), 0) / list.length;
      idx += 1;
      sheet.getCell(r, 1).value = idx;
      sheet.getCell(r, 2).value = p?.code || '';
      sheet.getCell(r, 3).value = p?.title || '';
      sheet.getCell(r, 4).value = list.length;
      sheet.getCell(r, 5).value = Math.round(avg * 100) / 100;
      r += 1;
    });
    finalize(sheet, headerRowIdx, r - 1, colConfigs);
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