const Sponsor = require('../models/Sponsor');
const SponsorCompetition = require('../models/SponsorCompetition');
const SponsorDeliverable = require('../models/SponsorDeliverable');
const { TIER_DEFAULT_DELIVERABLES } = require('../constants/sponsorConstants');
const SponsorContactLog = require('../models/SponsorContactLog');

const createSponsor = async ({ payload, actor }) => {
  const s = await Sponsor.create({ ...payload, createdBy: actor?.id, updatedBy: actor?.id });
  return s;
};

const createSponsorCompetition = async ({ payload, actor }) => {
  const sc = await SponsorCompetition.create({ ...payload, createdBy: actor?.id, updatedBy: actor?.id });
  const benefits = TIER_DEFAULT_DELIVERABLES[sc.tier] || [];
  await SponsorDeliverable.insertMany(benefits.map((b, i) => ({
    sponsorCompetitionId: sc._id, benefitName: b, displayOrder: i,
  })));
  return sc;
};

const updateDisbursement = async ({ id, receivedCash, actor }) => {
  const sc = await SponsorCompetition.findById(id);
  if (!sc) throw new Error('NOT_FOUND');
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
  const count = await SponsorCompetition.countDocuments({ sponsorId: id });
  if (count > 0) {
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
  const log = await SponsorContactLog.create({ sponsorId, ...payload, createdBy: actor?.id });
  return log;
};

module.exports = { createSponsor, createSponsorCompetition, updateDisbursement, deleteSponsor, getSponsorDetail, updateSponsor, updateSponsorStatus, updateDeliverable, addContactLog };
