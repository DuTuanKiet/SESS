const { unlink, lstat, realpath } = require('node:fs/promises');
const path = require('node:path');
const ApiError = require('../utils/apiError');
const sponsorService = require('../services/sponsorService');
const Sponsor = require('../models/Sponsor');
const SponsorCompetition = require('../models/SponsorCompetition');
const SponsorDeliverable = require('../models/SponsorDeliverable');
const SponsorContactLog = require('../models/SponsorContactLog');
const ExcelJS = require('exceljs');
const { Types } = require('mongoose');
const { buildImportTemplate, readRowsFromBuffer } = require('../utils/ctutExcelImporter');

const createSponsor = async (req, res) => {
  const s = await sponsorService.createSponsor({ payload: req.body, actor: req.user });
  res.status(201).json({ success: true, data: s });
};
const listSponsors = async (req, res) => {
  if (req.query.page !== undefined) {
    const { page: pageParam, limit: limitParam = '20', search = '', type, status, competitionId } = req.query;
    const page = Number(pageParam);
    const limit = Number(limitParam);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 ||
        !Number.isSafeInteger(limit) || limit < 1 || limit > 100 ||
        typeof search !== 'string' || search.length > 120 ||
        (type && !Sponsor.schema.path('type').enumValues.includes(type)) ||
        (status && !Sponsor.schema.path('partnershipStatus').enumValues.includes(status)) ||
        (competitionId && (typeof competitionId !== 'string' || !/^[0-9a-f]{24}$/i.test(competitionId)))) {
      throw ApiError.badRequest('Bộ lọc hoặc trang nhà tài trợ không hợp lệ.');
    }
    const match = {};
    if (type) match.type = type;
    if (status) match.partnershipStatus = status;
    if (search.trim()) {
      const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      match.$or = ['name', 'shortName', 'taxCode'].map((field) => ({ [field]: { $regex: term, $options: 'i' } }));
    }
    const fundingScope = { $expr: { $eq: ['$sponsorId', '$$sponsor'] } };
    if (competitionId) fundingScope.competitionId = new Types.ObjectId(competitionId);
    const totals = { totalCommittedCash: '$committedCash', totalReceivedCash: '$receivedCash', totalInKindValue: '$inKindValue' };
    const [result] = await Sponsor.aggregate([
      { $match: match },
      { $lookup: {
        from: SponsorCompetition.collection.name, let: { sponsor: '$_id' }, as: 'funding',
        pipeline: [{ $match: fundingScope }, { $group: {
          _id: null,
          competitionIds: { $addToSet: '$competitionId' },
          totalOutstandingCash: { $sum: { $cond: [
            { $eq: ['$disbursementStatus', 'CANCELLED'] }, 0,
            { $max: [0, { $subtract: [{ $ifNull: ['$committedCash', 0] }, { $ifNull: ['$receivedCash', 0] }] }] },
          ] } },
          ...Object.fromEntries(Object.entries(totals).map(([key, field]) => [key, { $sum: field }])),
        } }],
      } },
      ...(competitionId ? [{ $match: { 'funding.0': { $exists: true } } }] : []),
      { $set: {
        hasFunding: { $gt: [{ $size: '$funding' }, 0] },
        competitionIds: { $ifNull: [{ $arrayElemAt: ['$funding.competitionIds', 0] }, []] },
        ...Object.fromEntries([...Object.keys(totals), 'totalOutstandingCash'].map((key) => [
          key, { $ifNull: [{ $arrayElemAt: ['$funding.' + key, 0] }, null] },
        ])),
      } },
      { $unset: 'funding' },
      { $facet: {
        items: [{ $sort: { name: 1, _id: 1 } }, { $skip: (page - 1) * limit }, { $limit: limit },
          { $set: { competitionCount: { $size: '$competitionIds' } } }, { $unset: 'competitionIds' }],
        summary: [{ $group: {
          _id: null, total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$partnershipStatus', 'ACTIVE'] }, 1, 0] } },
          fundingCount: { $sum: { $cond: ['$hasFunding', 1, 0] } },
          competitionSets: { $addToSet: '$competitionIds' },
          ...Object.fromEntries([...Object.keys(totals), 'totalOutstandingCash'].map((key) => [key, { $sum: '$' + key }])),
        } }, { $set: { competitionCount: { $size: { $reduce: {
          input: '$competitionSets', initialValue: [], in: { $setUnion: ['$$value', '$$this'] },
        } } } } }, { $unset: ['_id', 'competitionSets'] }],
      } },
    ]);
    const { total = 0, ...summary } = result.summary[0] || {};
    return res.json({ success: true, data: result.items, meta: { page, limit, total, summary } });
  }
  const items = await Sponsor.find({}).limit(100).lean();
  const totals = await SponsorCompetition.aggregate([
    { $match: { sponsorId: { $in: items.map((item) => item._id) } } },
    { $group: { _id: '$sponsorId', totalCommittedCash: { $sum: '$committedCash' },
      totalReceivedCash: { $sum: '$receivedCash' }, totalInKindValue: { $sum: '$inKindValue' } } },
  ]);
  const byId = new Map(totals.map(({ _id, ...values }) => [String(_id), values]));
  res.json({ success: true, data: items.map((item) => ({ ...item, ...byId.get(String(item._id)) })) });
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
    if (e.code === 'HAS_LINKED') return res.status(409).json({ success: false, message: 'Hồ sơ đã có đợt tài trợ hoặc lịch sử trao đổi.' });
    throw e;
  }
};
const persistUpload = async (file, persist) => {
  if (!file) throw ApiError.badRequest('Thiếu tệp tải lên.');
  try {
    return await persist(file);
  } catch (error) {
    // A connection error can leave the write outcome unknown. Preserve the file for reconciliation.
    if (error.isOperational || error.name === 'ValidationError' || error.name === 'CastError') {
      await unlink(file.path).catch((cleanupError) => {
        console.error('[SponsorUpload] Cleanup failed:', cleanupError.code);
      });
    } else {
      console.error('[SponsorUpload] Uncertain persistence outcome:', file.filename);
    }
    throw error;
  }
};

const uploadLogo = async (req, res) => {
  const url = await persistUpload(req.file, async (file) => {
    const logoUrl = '/uploads/sponsor-logos/' + file.filename;
    if (req.body.sponsorId !== undefined) {
      await sponsorService.attachLogo({ sponsorId: req.body.sponsorId, url: logoUrl });
    }
    return logoUrl;
  });
  res.json({ success: true, url });
};

const uploadDocument = async (req, res) => {
  const url = await persistUpload(req.file, (file) => sponsorService.attachDocument({
    competitionId: req.body.sponsorCompetitionId, file, actor: req.user,
  }));
  res.json({ success: true, url });
};

const downloadDocument = async (req, res, next) => {
  const { directory, filename, name } = await sponsorService.getDocumentFile(req.params.competitionId, req.params.documentId);
  const filePath = path.join(directory, filename);
  const info = await lstat(filePath).catch((error) => {
    if (error.code === 'ENOENT') throw ApiError.notFound('Không tìm thấy tệp tài liệu.');
    throw error;
  });
  if (!info.isFile() || path.dirname(await realpath(filePath)) !== path.resolve(directory)) {
    throw ApiError.notFound('Không tìm thấy tệp tài liệu.');
  }
  res.set('Cache-Control', 'private, no-store');
  res.type('application/octet-stream');
  res.download(filename, name || 'tai-lieu', { root: directory, dotfiles: 'deny' }, (error) => {
    if (error) next(error);
  });
};

const exportListExcel = async (req, res) => {
  const sponsors = await Sponsor.find({}).lean();
  const scs = await SponsorCompetition.find({}).lean();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Danh_Sach');
  ws.addRow(['Tên', 'MST', 'Loại hình', 'Trạng thái', 'Tiền mặt cam kết', 'Tiền mặt thực nhận', 'Chênh lệch', 'Giá trị hiện vật', 'Số năm đồng hành']);
  for (const s of sponsors) {
    const linked = scs.filter((x) => String(x.sponsorId) === String(s._id));
    const committed = linked.reduce((a, b) => a + (b.committedCash || 0), 0);
    const received = linked.reduce((a, b) => a + (b.receivedCash || 0), 0);
    const inKind = linked.reduce((a, b) => a + (b.inKindValue || 0), 0);
    const years = new Set(linked.map((x) => x.year)).size;
    ws.addRow([s.name, s.taxCode, s.type, s.partnershipStatus, committed, received, committed - received, inKind, years]);
  }
  const last = ws.rowCount;
  const total = ws.addRow(['Tổng cộng']);
  if (sponsors.length) {
    for (const letter of ['E', 'F', 'G', 'H']) {
      ws.getColumn(letter).numFmt = '#,##0';
      total.getCell(letter).value = { formula: 'SUM(' + letter + '2:' + letter + last + ')' };
    }
  }
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=sponsors.xlsx');
  await wb.xlsx.write(res);
  res.end();
};
const exportDetailExcel = async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) throw ApiError.badRequest('ID không hợp lệ.');
  const { sponsor, sponsorCompetitions, deliverables, contactLogs } = await sponsorService.getSponsorDetail({ id: req.params.id });
  const workbook = new ExcelJS.Workbook();
  const general = workbook.addWorksheet('Thong_Tin_Chung');
  general.addRows([['Tên', sponsor.name], ['MST', sponsor.taxCode], ['Trạng thái', sponsor.partnershipStatus], ['Website', sponsor.website]]);
  const finance = workbook.addWorksheet('Tai_Chinh_Tai_Tro');
  finance.addRow(['Năm', 'Cuộc thi', 'Cam kết (VNĐ)', 'Thực nhận (VNĐ)', 'Hiện vật (VNĐ)', 'Trạng thái']);
  for (const item of sponsorCompetitions) {
    finance.addRow([item.year, item.competitionId?.name, item.committedCash, item.receivedCash, item.inKindValue, item.disbursementStatus]);
  }
  if (sponsorCompetitions.length) {
    const last = finance.rowCount;
    const total = finance.addRow(['Tổng cộng']);
    for (const letter of ['C', 'D', 'E']) {
      finance.getColumn(letter).numFmt = '#,##0';
      total.getCell(letter).value = { formula: 'SUM(' + letter + '2:' + letter + last + ')' };
    }
  }
  const benefits = workbook.addWorksheet('Quyen_Loi_Nghiem_Thu');
  benefits.addRow(['Quyền lợi', 'Trạng thái', 'Ghi chú minh chứng']);
  for (const item of deliverables) benefits.addRow([item.benefitName, item.status, item.evidenceNote]);
  const history = workbook.addWorksheet('Lich_Su_Trao_Doi');
  history.addRow(['Ngày', 'Nội dung']);
  for (const item of contactLogs) history.addRow([item.contactDate, item.summary]);
  history.getColumn(1).numFmt = 'dd/mm/yyyy';
  for (const sheet of workbook.worksheets) {
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((column) => { column.width = 24; });
  }
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=sponsor_' + req.params.id + '.xlsx');
  await workbook.xlsx.write(res);
  res.end();
};

const importTemplate = async (_req, res) => {
  const { workbook, filename } = await buildImportTemplate({
    filename: 'mau-nha-tai-tro.xlsx',
    columns: sponsorService.sponsorImportColumns,
    title: 'BIỂU MẪU NHẬP NHÀ TÀI TRỢ',
  });
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.attachment(filename).send(Buffer.from(await workbook.xlsx.writeBuffer()));
};
const importPreview = async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Thiếu tệp Excel.');
  let rows;
  try {
    rows = await readRowsFromBuffer(req.file.buffer, req.file.originalname);
  } catch {
    throw ApiError.badRequest('Không đọc được tệp Excel hoặc CSV.');
  }
  const data = await sponsorService.processSponsorImport(rows.map(({ __rowNumber, ...data }) => ({ rowNumber: __rowNumber, data })));
  res.json({ success: true, data });
};
const importCommit = async (req, res) => {
  const data = await sponsorService.processSponsorImport(req.body.rows, { commit: true, actor: req.user });
  const skipped = data.rows.length - data.imported;
  res.json({ success: true, data, message: 'Đã nhập ' + data.imported + ' dòng, bỏ qua ' + skipped + ' dòng.' });
};

module.exports = { importTemplate, importPreview, importCommit, createSponsor, listSponsors, createSponsorCompetition, updateDisbursement, deleteSponsor, uploadLogo, uploadDocument, downloadDocument, exportListExcel, exportDetailExcel, getSponsorDetail: async (req, res) => { const data = await sponsorService.getSponsorDetail({ id: req.params.id }); res.json({ success: true, data }); }, updateSponsor: async (req, res) => { const data = await sponsorService.updateSponsor({ id: req.params.id, payload: req.body, actor: req.user }); res.json({ success: true, data }); }, updateSponsorStatus: async (req, res) => { const data = await sponsorService.updateSponsorStatus({ id: req.params.id, status: req.body.partnershipStatus, actor: req.user }); res.json({ success: true, data }); }, updateDeliverable: async (req, res) => { const data = await sponsorService.updateDeliverable({ deliverableId: req.params.deliverableId, payload: req.body, actor: req.user }); res.json({ success: true, data }); }, addContactLog: async (req, res) => { const data = await sponsorService.addContactLog({ sponsorId: req.params.id, payload: req.body, actor: req.user }); res.status(201).json({ success: true, data }); } };
