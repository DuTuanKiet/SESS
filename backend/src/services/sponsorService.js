const path = require('node:path');
const { Types } = require('mongoose');
const ApiError = require('../utils/apiError');
const Sponsor = require('../models/Sponsor');
const Competition = require('../models/Competition');
const SponsorCompetition = require('../models/SponsorCompetition');
const SponsorDeliverable = require('../models/SponsorDeliverable');
const { TIER_DEFAULT_DELIVERABLES } = require('../constants/sponsorConstants');
const SponsorContactLog = require('../models/SponsorContactLog');
const { splitRowCoreAndExtra } = require('../utils/ctutExcelImporter');

const sponsorImportColumns = [
  ['name', 'Tên đơn vị'], ['shortName', 'Tên viết tắt'], ['taxCode', 'MST'],
  ['type', 'Loại hình'], ['industry', 'Lĩnh vực'], ['address', 'Địa chỉ'], ['website', 'Website'],
  ['partnershipStatus', 'Trạng thái'], ['legalRepName', 'Người đại diện PL'],
  ['contactPersonName', 'Đầu mối liên hệ'], ['contactPersonPhone', 'SĐT'],
  ['contactPersonEmail', 'Email'], ['notes', 'Ghi chú'],
].map(([key, label]) => ({ key, label, required: key === 'name' }));

const sponsorImportFieldMap = Object.fromEntries(sponsorImportColumns.map(({ key, label }) => [key, [key, label]]));

async function processSponsorImport(rows, { commit = false, actor } = {}) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 500) {
    throw ApiError.badRequest('Tệp nhập phải có từ 1 đến 500 dòng.');
  }
  const source = rows.map((row, index) => {
    if (!row?.data || Object.getPrototypeOf(row.data) !== Object.prototype) {
      throw ApiError.badRequest('Dòng nhập không hợp lệ.');
    }
    const data = Object.fromEntries(Object.entries(row.data)
      .filter(([key, value]) => !['__proto__', 'constructor', 'prototype'].includes(key) &&
        ['string', 'number', 'boolean'].includes(typeof value)));
    return { rowNumber: row.rowNumber ?? index + 1, data };
  });
  const { rows: parsed, extraFields } = splitRowCoreAndExtra(source, sponsorImportFieldMap);
  const labels = Object.fromEntries(extraFields.map(({ key, label }) => [key, label]));
  const names = new Set();
  const taxes = new Set();
  const results = [];
  let imported = 0;
  for (const [index, row] of parsed.entries()) {
    const errors = [];
    const { coreData, extraData } = row;
    const optional = Object.fromEntries(Object.entries(coreData).filter(([, value]) => value !== ''));
    const payload = { ...optional, extraFields: extraData, extraFieldLabels: Object.fromEntries(
      Object.keys(extraData).map((key) => [key, labels[key]]),
    ) };
    const document = new Sponsor({ ...payload, createdBy: actor?._id ?? actor?.id, updatedBy: actor?._id ?? actor?.id });
    try {
      await document.validate();
    } catch (error) {
      if (error.name !== 'ValidationError') throw error;
      errors.push(...Object.values(error.errors).map((issue) => issue.message));
    }
    if (document.website && !/^https?:\/\//i.test(document.website)) errors.push('Website phải dùng HTTP hoặc HTTPS.');
    const name = document.name?.toLocaleLowerCase('vi-VN');
    const tax = document.taxCode;
    if (!errors.length) {
      const duplicate = names.has(name) || (tax && taxes.has(tax)) || await Sponsor.exists({
        $or: [{ name: document.name }, ...(tax ? [{ taxCode: tax }] : [])],
      }).collation({ locale: 'vi', strength: 2 });
      if (duplicate) errors.push('Tên hoặc mã số thuế đã tồn tại.');
    }
    if (!errors.length) {
      names.add(name);
      if (tax) taxes.add(tax);
      if (commit) {
        try {
          await document.save();
          imported += 1;
        } catch (error) {
          if (error.code !== 11000) throw error;
          errors.push('Tên hoặc mã số thuế đã tồn tại.');
        }
      }
    }
    results.push({ rowNumber: row.rowNumber, data: { ...source[index].data, ...coreData }, valid: errors.length === 0, errors });
  }
  return { rows: results, imported };
}


const createSponsor = async ({ payload, actor }) => {
  const s = await Sponsor.create({ ...payload, createdBy: actor?.id, updatedBy: actor?.id });
  return s;
};

const createSponsorCompetition = async ({ payload, actor }) => {
  const { sponsorId, competitionId, year, tier, committedCash, inKindDescription, inKindValue } = payload;
  assertId(sponsorId);
  assertId(competitionId);
  if (!Number.isInteger(year) || year < 1900 || year > 2100 ||
      ![committedCash, inKindValue].every((value) => value === undefined || (Number.isSafeInteger(value) && value >= 0))) {
    throw ApiError.badRequest('Năm hoặc giá trị tài trợ không hợp lệ.');
  }
  const [sponsor, competition] = await Promise.all([Sponsor.exists({ _id: sponsorId }), Competition.exists({ _id: competitionId })]);
  if (!sponsor || !competition) throw ApiError.notFound('Không tìm thấy nhà tài trợ hoặc cuộc thi.');
  const sc = await SponsorCompetition.create({ sponsorId, competitionId, year, tier, committedCash, inKindDescription, inKindValue,
    createdBy: actor?.id, updatedBy: actor?.id }).catch((error) => {
    if (error.code === 11000) throw ApiError.conflict('Đợt tài trợ cho cuộc thi và năm này đã tồn tại.');
    throw error;
  });
  const benefits = TIER_DEFAULT_DELIVERABLES[sc.tier] || [];
  try {
    await SponsorDeliverable.insertMany(benefits.map((b, i) => ({
      sponsorCompetitionId: sc._id, benefitName: b, displayOrder: i,
    })));
  } catch (error) {
    await SponsorDeliverable.deleteMany({ sponsorCompetitionId: sc._id });
    await SponsorCompetition.deleteOne({ _id: sc._id });
    throw error;
  }
  return sc;
};

const updateDisbursement = async ({ id, receivedCash, actor }) => {
  assertId(id);
  if (!Number.isSafeInteger(receivedCash) || receivedCash < 0) throw ApiError.badRequest('Tiền thực nhận không hợp lệ.');
  const sc = await SponsorCompetition.findById(id);
  if (!sc) throw ApiError.notFound('Không tìm thấy đợt tài trợ.');
  if (sc.disbursementStatus === 'CANCELLED') throw ApiError.conflict('Đợt tài trợ đã hủy.');
  sc.receivedCash = receivedCash;
  let status = 'COMMITTED';
  if (receivedCash > 0 && receivedCash < sc.committedCash) status = 'PARTIAL';
  if (sc.committedCash > 0 && receivedCash >= sc.committedCash) status = 'COMPLETED';
  if (receivedCash === 0) status = 'COMMITTED';
  sc.disbursementStatus = status;
  sc.updatedBy = actor?.id;
  await sc.save();
  const warning = receivedCash > sc.committedCash ? 'receivedCash exceeds committedCash' : null;
  return { sc, warning };
};

const deleteSponsor = async ({ id }) => {
  const [funding, contact] = await Promise.all([
    SponsorCompetition.exists({ sponsorId: id }),
    SponsorContactLog.exists({ sponsorId: id }),
  ]);
  if (funding || contact) {
    const err = new Error('HAS_LINKED'); err.code = 'HAS_LINKED'; throw err;
  }
  await Sponsor.findByIdAndDelete(id);
};

const getSponsorDetail = async ({ id }) => {
  const sponsor = await Sponsor.findById(id).lean();
  if (!sponsor) { const e = new Error('NOT_FOUND'); e.code = 'NOT_FOUND'; throw e; }
  const scs = await SponsorCompetition.find({ sponsorId: id }).populate('competitionId', 'name code').lean();
  const scIds = scs.map((s) => s._id);
  const deliverables = await SponsorDeliverable.find({ sponsorCompetitionId: { $in: scIds } }).lean();
  const contactLogs = await SponsorContactLog.find({ sponsorId: id }).sort({ contactDate: -1 }).lean();
  const totalCommittedCash = scs.reduce((a, b) => a + (b.committedCash || 0), 0);
  const totalReceivedCash = scs.reduce((a, b) => a + (b.receivedCash || 0), 0);
  const totalInKindValue = scs.reduce((a, b) => a + (b.inKindValue || 0), 0);
  const yearsOfPartnership = new Set(scs.map((s) => s.year)).size;
  return { sponsor, sponsorCompetitions: scs, deliverables, contactLogs, totalCommittedCash, totalReceivedCash, totalInKindValue, yearsOfPartnership };
};

const updateSponsor = async ({ id, payload, actor }) => {
  const s = await Sponsor.findByIdAndUpdate(id, { ...payload, updatedBy: actor?.id }, { new: true });
  if (!s) { const e = new Error('NOT_FOUND'); e.code = 'NOT_FOUND'; throw e; }
  return s;
};

const updateSponsorStatus = async ({ id, status, actor }) => {
  const s = await Sponsor.findByIdAndUpdate(id, { partnershipStatus: status, updatedBy: actor?.id }, { new: true });
  if (!s) { const e = new Error('NOT_FOUND'); e.code = 'NOT_FOUND'; throw e; }
  return s;
};

const updateDeliverable = async ({ deliverableId, payload, actor }) => {
  const d = await SponsorDeliverable.findById(deliverableId);
  if (!d) { const e = new Error('NOT_FOUND'); e.code = 'NOT_FOUND'; throw e; }
  d.status = payload.status || d.status;
  if (payload.evidenceUrl !== undefined) d.evidenceUrl = payload.evidenceUrl;
  if (payload.evidenceNote !== undefined) d.evidenceNote = payload.evidenceNote;
  if (payload.status === 'COMPLETED') {
    d.completedAt = new Date();
    d.verifiedBy = actor?.id;
    d.verifiedAt = new Date();
  }
  d.updatedBy = actor?.id;
  await d.save();
  return d;
};

const addContactLog = async ({ sponsorId, payload, actor }) => {
  assertId(sponsorId);
  if (!await Sponsor.exists({ _id: sponsorId })) throw ApiError.notFound('Không tìm thấy nhà tài trợ.');
  const { contactType, contactDate, summary } = payload;
  if (typeof summary !== 'string' || !summary.trim() || summary.length > 2000) {
    throw ApiError.badRequest('Nội dung trao đổi phải có từ 1–2000 ký tự.');
  }
  const log = await SponsorContactLog.create({ sponsorId, contactType, contactDate, summary: summary.trim(), createdBy: actor?.id });
  return log;
};

const { uploadsDir, privateUploadsDir } = require('../config/env');
const publicLogoDir = path.join(uploadsDir, 'sponsor-logos');
const legacyUploadDir = path.join(uploadsDir, 'sponsors');
const privateDocumentDir = path.join(privateUploadsDir, 'sponsors');
const legacyUrlPrefix = '/uploads/sponsors/';
const documentUrlPrefix = '/admin/sponsors/competitions/';
const safeFilename = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}_. ()-]*$/u;

const assertId = (id) => {
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id)) throw ApiError.badRequest('ID không hợp lệ.');
};

const getDocumentFile = async (competitionId, documentId) => {
  assertId(competitionId);
  assertId(documentId);
  const record = await SponsorCompetition.findById(competitionId).select('documents').lean();
  const document = record?.documents.find((item) => String(item._id) === documentId.toLowerCase());
  if (!document) throw ApiError.notFound('Không tìm thấy tài liệu tài trợ.');
  if (document.url === `${documentUrlPrefix}${competitionId.toLowerCase()}/documents/${documentId.toLowerCase()}`) {
    return { directory: privateDocumentDir, filename: documentId.toLowerCase(), name: document.name };
  }
  if (document.url?.startsWith(legacyUrlPrefix)) {
    const filename = document.url.slice(legacyUrlPrefix.length);
    if (safeFilename.test(filename) && !/[. ]$/.test(filename)) {
      return { directory: legacyUploadDir, filename, name: document.name || filename };
    }
  }
  throw ApiError.notFound('Không tìm thấy tệp tài liệu.');
};

const attachDocument = async ({ competitionId, file, actor }) => {
  assertId(competitionId);
  const id = new Types.ObjectId(file.filename);
  const url = `${documentUrlPrefix}${competitionId.toLowerCase()}/documents/${id}`;
  const result = await SponsorCompetition.updateOne(
    { _id: competitionId },
    { $push: { documents: { _id: id, url, name: file.originalname, uploadedBy: actor?._id ?? actor?.id } } },
    { runValidators: true },
  );
  if (!result.matchedCount) throw ApiError.notFound('Không tìm thấy hồ sơ tài trợ.');
  return url;
};

const attachLogo = async ({ sponsorId, url }) => {
  assertId(sponsorId);
  const result = await Sponsor.updateOne({ _id: sponsorId }, { $set: { logoUrl: url } });
  if (!result.matchedCount) throw ApiError.notFound('Không tìm thấy nhà tài trợ.');
};

const isLegacyPublicLogo = async (filename) => {
  if (!safeFilename.test(filename) || !/\.(jpe?g|png|webp)$/i.test(filename)) return false;
  const url = legacyUrlPrefix + filename;
  const [logo, document] = await Promise.all([
    Sponsor.exists({ logoUrl: url }),
    SponsorCompetition.exists({ 'documents.url': url }).collation({ locale: 'en', strength: 2 }),
  ]);
  return Boolean(logo && !document);
};

const listPublicSponsors = async (competitionId) => {
  if (competitionId !== undefined) assertId(competitionId);
  const competitions = await Competition.find({ isPublic: true, ...(competitionId ? { _id: competitionId } : {}) })
    .select('name code').lean();
  const byId = new Map(competitions.map((event) => [String(event._id), event]));
  const relations = await SponsorCompetition.find({ competitionId: { $in: competitions.map((event) => event._id) } })
    .select('sponsorId competitionId tier').lean();
  const links = new Map();
  for (const relation of relations) {
    const id = String(relation.sponsorId);
    if (!links.has(id)) links.set(id, []);
    links.get(id).push(relation);
  }
  const sponsors = await Sponsor.find({ partnershipStatus: 'ACTIVE', ...(competitionId ? { _id: { $in: [...links.keys()] } } : {}) })
    .select('name shortName logoUrl website type').sort({ name: 1 }).lean();
  const tiers = Object.keys(TIER_DEFAULT_DELIVERABLES);
  return sponsors.map(({ _id, name, shortName, logoUrl, website, type }) => {
    const related = links.get(String(_id)) ?? [];
    const highestTier = tiers.find((tier) => related.some((record) => record.tier === tier)) ?? null;
    return {
      _id, name, shortName, logoUrl, website, type, highestTier,
      competitions: [...new Set(related.map((record) => String(record.competitionId)))].map((id) => byId.get(id)),
    };
  });
};

module.exports = {
  listPublicSponsors, sponsorImportColumns, processSponsorImport,
  publicLogoDir, privateDocumentDir, getDocumentFile, attachDocument, attachLogo, isLegacyPublicLogo,
  createSponsor, createSponsorCompetition, updateDisbursement, deleteSponsor, getSponsorDetail,
  updateSponsor, updateSponsorStatus, updateDeliverable, addContactLog,
};
