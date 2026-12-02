const sponsorService = require('../services/sponsorService');
const Sponsor = require('../models/Sponsor');
const SponsorCompetition = require('../models/SponsorCompetition');
const SponsorDeliverable = require('../models/SponsorDeliverable');
const SponsorContactLog = require('../models/SponsorContactLog');
const ExcelJS = require('exceljs');

const createSponsor = async (req, res) => {
  const s = await sponsorService.createSponsor({ payload: req.body, actor: req.user });
  res.status(201).json({ success: true, data: s });
};
const listSponsors = async (req, res) => {
  const items = await Sponsor.find({}).limit(100);
  res.json({ success: true, data: items });
};
const createSponsorCompetition = async (req, res) => {
  const sc = await sponsorService.createSponsorCompetition({ payload: req.body, actor: req.user });
  res.status(201).json({ success: true, data: sc });
};
const updateDisbursement = async (req, res) => {
  const { sc, warning } = await sponsorService.updateDisbursement({ id: req.params.id, receivedCash: req.body.receivedCash, actor: req.user });
  res.json({ success: true, data: sc, warning });
};
const deleteSponsor = async (req, res) => {
  try {
    await sponsorService.deleteSponsor({ id: req.params.id });
    res.json({ success: true });
  } catch (e) {
    if (e.code === 'HAS_LINKED') return res.status(409).json({ success: false, message: 'Sponsor has linked competitions' });
    throw e;
  }
};
const uploadLogo = async (req, res) => {
  res.json({ success: true, url: `/uploads/sponsors/${req.file.filename}` });
};
const uploadDocument = async (req, res) => {
  res.json({ success: true, url: `/uploads/sponsors/${req.file.filename}` });
};
const exportListExcel = async (req, res) => {
  const sponsors = await Sponsor.find({}).lean();
  const scs = await SponsorCompetition.find({}).lean();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Danh_Sach');
  ws.addRow(['Tên', 'MST', 'Loại hình', 'Trạng thái', 'Tiền mặt cam kết', 'Tiền mặt thực nhận', 'Chênh lệch', 'Giá trị hiện vật', 'Số năm đồng hành']);
  let totalCommitted = 0, totalReceived = 0, totalInKind = 0;
  for (const s of sponsors) {
    const linked = scs.filter((x) => String(x.sponsorId) === String(s._id));
    const committed = linked.reduce((a, b) => a + (b.committedCash || 0), 0);
    const received = linked.reduce((a, b) => a + (b.receivedCash || 0), 0);
    const inKind = linked.reduce((a, b) => a + (b.inKindValue || 0), 0);
    const years = new Set(linked.map((x) => x.year)).size;
    totalCommitted += committed; totalReceived += received; totalInKind += inKind;
    ws.addRow([s.name, s.taxCode, s.type, s.partnershipStatus, committed, received, committed - received, inKind, years]);
  }
  const lastRow = ws.rowCount + 1;
  ws.addRow(['Tổng', '', '', '', totalCommitted, totalReceived, totalCommitted - totalReceived, totalInKind, '']);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=sponsors.xlsx');
  await wb.xlsx.write(res);
  res.end();
};
const exportDetailExcel = async (req, res) => {
  const sponsor = await Sponsor.findById(req.params.id).lean();
  const scs = await SponsorCompetition.find({ sponsorId: req.params.id }).lean();
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet('Thong_Tin_Chung').addRow(['Tên', sponsor?.name]);
  wb.addWorksheet('Tai_Chinh_Tai_Tro');
  wb.addWorksheet('Quyen_Loi_Nghiem_Thu');
  wb.addWorksheet('Lich_Su_Trao_Doi');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=sponsor_${req.params.id}.xlsx`);
  await wb.xlsx.write(res);
  res.end();
};

module.exports = { createSponsor, listSponsors, createSponsorCompetition, updateDisbursement, deleteSponsor, uploadLogo, uploadDocument, exportListExcel, exportDetailExcel, getSponsorDetail: async (req, res) => { const data = await sponsorService.getSponsorDetail({ id: req.params.id }); res.json({ success: true, data }); }, updateSponsor: async (req, res) => { const data = await sponsorService.updateSponsor({ id: req.params.id, payload: req.body, actor: req.user }); res.json({ success: true, data }); }, updateSponsorStatus: async (req, res) => { const data = await sponsorService.updateSponsorStatus({ id: req.params.id, status: req.body.partnershipStatus, actor: req.user }); res.json({ success: true, data }); }, updateDeliverable: async (req, res) => { const data = await sponsorService.updateDeliverable({ deliverableId: req.params.deliverableId, payload: req.body, actor: req.user }); res.json({ success: true, data }); }, addContactLog: async (req, res) => { const data = await sponsorService.addContactLog({ sponsorId: req.params.id, payload: req.body, actor: req.user }); res.status(201).json({ success: true, data }); } };
