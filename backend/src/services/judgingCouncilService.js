const JudgingCouncil = require('../models/JudgingCouncil');
const Competition = require('../models/Competition');
const ApiError = require('../utils/apiError');
const { assertObjectId } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const { buildPagination } = require('../utils/pagination');

const listCouncils = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const filter = {};
  if (query.competitionId) filter.competitionId = query.competitionId;
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    JudgingCouncil.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    JudgingCouncil.countDocuments(filter),
  ]);
  return { items, pagination: buildPagination({ page, limit, total }) };
};

const createCouncil = async (payload = {}, actor) => {
  const name = String(payload.name || '').trim();
  const decisionNumber = String(payload.decisionNumber || '').trim().toUpperCase();
  const chairEmail = String(payload.chairEmail || '').trim().toLowerCase();
  const secretaryEmail = String(payload.secretaryEmail || '').trim().toLowerCase();
  const roundNumber = Number(payload.roundNumber);

  if (!name || !decisionNumber || !payload.competitionId || !roundNumber || !chairEmail || !secretaryEmail) {
    throw ApiError.badRequest('Vui lòng điền đầy đủ thông tin bắt buộc của hội đồng.', 'MISSING_FIELD');
  }
  if (chairEmail === secretaryEmail) {
    throw ApiError.badRequest('Chủ tịch và Thư ký hội đồng phải là hai người khác nhau.', 'INVALID_COUNCIL');
  }
  assertObjectId(payload.competitionId, 'competitionId');
  const competition = await Competition.findById(payload.competitionId).lean();
  if (!competition) throw ApiError.notFound('Không tìm thấy cuộc thi', 'COMPETITION_NOT_FOUND');

  const council = await JudgingCouncil.create({
    name,
    decisionNumber,
    competitionId: payload.competitionId,
    roundNumber,
    chairEmail,
    secretaryEmail,
    memberEmails: Array.isArray(payload.memberEmails) ? payload.memberEmails : [],
    status: payload.status || 'ACTIVE',
    note: payload.note || '',
    createdBy: actor?._id ?? actor ?? null,
    updatedBy: actor?._id ?? actor ?? null,
  });

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_COUNCIL,
    targetEntity: AUDIT_ENTITIES.JUDGING_COUNCILS,
    targetId: council._id,
    newValues: { name: council.name, decisionNumber: council.decisionNumber },
  });
  return council;
};

const updateCouncil = async (id, payload = {}, actor) => {
  assertObjectId(id, 'id');
  const council = await JudgingCouncil.findById(id);
  if (!council) throw ApiError.notFound('Không tìm thấy hội đồng', 'COUNCIL_NOT_FOUND');

  const chairEmail = String(payload.chairEmail ?? council.chairEmail).trim().toLowerCase();
  const secretaryEmail = String(payload.secretaryEmail ?? council.secretaryEmail).trim().toLowerCase();
  if (chairEmail === secretaryEmail) {
    throw ApiError.badRequest('Chủ tịch và Thư ký hội đồng phải là hai người khác nhau.', 'INVALID_COUNCIL');
  }

  const fields = ['name', 'decisionNumber', 'competitionId', 'roundNumber', 'chairEmail', 'secretaryEmail', 'memberEmails', 'status', 'note'];
  for (const f of fields) {
    if (payload[f] !== undefined) council.set(f, payload[f]);
  }
  council.updatedBy = actor?._id ?? actor ?? null;
  await council.save();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.UPDATE_COUNCIL,
    targetEntity: AUDIT_ENTITIES.JUDGING_COUNCILS,
    targetId: council._id,
    newValues: { name: council.name, status: council.status },
  });
  return council;
};

const deleteCouncil = async (id, actor) => {
  assertObjectId(id, 'id');
  const council = await JudgingCouncil.findByIdAndDelete(id).lean();
  if (!council) throw ApiError.notFound('Không tìm thấy hội đồng', 'COUNCIL_NOT_FOUND');
  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.DELETE_COUNCIL,
    targetEntity: AUDIT_ENTITIES.JUDGING_COUNCILS,
    targetId: council._id,
    oldValues: { name: council.name, decisionNumber: council.decisionNumber },
  });
  return { deleted: true };
};

module.exports = { listCouncils, createCouncil, updateCouncil, deleteCouncil };