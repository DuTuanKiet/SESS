const JudgingCouncil = require('../models/JudgingCouncil');
const Competition = require('../models/Competition');
const EvaluationRound = require('../models/EvaluationRound');
const Project = require('../models/Project');
const HumanEvaluation = require('../models/HumanEvaluation');
const User = require('../models/User');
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
  if (!items.length) return { items, pagination: buildPagination({ page, limit, total }) };

  // --- Thông tin cuộc thi ---
  const compIds = [...new Set(items.map((i) => i.competitionId).filter(Boolean))];
  const competitions = await Competition.find({ _id: { $in: compIds } }).select('_id code name').lean();
  const compMap = new Map(competitions.map((c) => [String(c._id), c]));

  // --- Thông tin vòng thi (theo competitionId + roundNumber) ---
  const roundKeys = [...new Set(items.map((i) => `${i.competitionId}|${i.roundNumber}`))];
  const roundPromises = roundKeys.map((key) => {
    const [cid, rn] = key.split('|');
    return EvaluationRound.findOne({ competitionId: cid, roundNumber: Number(rn) })
      .select('_id roundNumber roundName competitionId')
      .lean();
  });
  const rounds = (await Promise.all(roundPromises)).filter(Boolean);
  const roundMap = new Map(
    rounds.map((r) => [`${String(r.competitionId)}|${r.roundNumber}`, r]),
  );

  // --- Giám khảo thuộc mỗi hội đồng (theo email) ---
  const allEmails = [...new Set(items.flatMap((i) => [i.chairEmail, i.secretaryEmail, ...(i.memberEmails || [])]).filter(Boolean))];
  const judgeByEmail = new Map();
  if (allEmails.length) {
    const users = await User.find({ email: { $in: allEmails } }).select('_id email').lean();
    for (const u of users) judgeByEmail.set(String(u.email).toLowerCase(), String(u._id));
  }
  const councilJudgeIds = new Map();
  for (const item of items) {
    const emails = [item.chairEmail, item.secretaryEmail, ...(item.memberEmails || [])]
      .map((e) => String(e).toLowerCase())
      .filter(Boolean);
    const ids = [...new Set(emails.map((e) => judgeByEmail.get(e)).filter(Boolean))];
    councilJudgeIds.set(String(item._id), ids);
  }

  // --- Phiếu chấm trong phạm vi hội đồng (vòng thi + giám khảo hội đồng) ---
  const roundIds = rounds.map((r) => r._id);
  const allJudgeIds = [...new Set([...councilJudgeIds.values()].flat())];
  const evalFilter = {
    $or: [
      { evaluationRoundId: { $in: roundIds } },
      ...(allJudgeIds.length ? [{ evaluatorId: { $in: allJudgeIds } }] : []),
    ],
  };
  const evals = await HumanEvaluation.find(evalFilter).select('projectId evaluatorId evaluationRoundId').lean();

  const councilProjectSets = new Map(items.map((i) => [String(i._id), new Set()]));
  for (const e of evals) {
    const eRound = String(e.evaluationRoundId);
    const eJudge = String(e.evaluatorId);
    const eProject = String(e.projectId);
    for (const item of items) {
      const cid = String(item._id);
      const round = roundMap.get(`${item.competitionId}|${item.roundNumber}`);
      const inRound = Boolean(round && eRound === String(round._id));
      const inJudge = councilJudgeIds.get(cid).includes(eJudge);
      if (inRound || inJudge) councilProjectSets.get(cid).add(eProject);
    }
  }

  const projectIds = [...new Set([...councilProjectSets.values()].flatMap((s) => [...s]))];
  const projects = await Project.find({ _id: { $in: projectIds } }).select('_id code title name').lean();
  const projectMap = new Map(projects.map((p) => [String(p._id), p]));

  const decorated = items.map((item) => {
    const cid = String(item._id);
    const comp = compMap.get(String(item.competitionId));
    const round = roundMap.get(`${item.competitionId}|${item.roundNumber}`);
    const pids = [...councilProjectSets.get(cid)];
    return {
      ...item,
      competition: comp
        ? { _id: comp._id, code: comp.code, title: comp.name }
        : null,
      round: round
        ? { _id: round._id, roundNumber: round.roundNumber, roundName: round.roundName }
        : null,
      projectCount: pids.length,
      projects: pids.map((pid) => {
        const p = projectMap.get(pid);
        return { id: pid, code: p ? p.code : '', title: p ? (p.title || p.name || '') : '' };
      }),
    };
  });

  return { items: decorated, pagination: buildPagination({ page, limit, total }) };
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

  // Kiểm tra hội đồng có ít nhất 1 thành viên có vai trò Judge trong hệ thống
  const allEmails = [chairEmail, secretaryEmail, ...(Array.isArray(payload.memberEmails) ? payload.memberEmails : [])].filter(Boolean);
  const judgeUsers = await User.find({
    email: { $in: allEmails.map(e => e.toLowerCase()) },
    $or: [{ role: 'judge' }, { systemRole: 'judge' }],
  }).lean();
  if (!judgeUsers.length) {
    throw ApiError.badRequest('Hội đồng Giám khảo phải có ít nhất một thành viên có vai trò Giám khảo trong hệ thống.', 'COUNCIL_NO_JUDGES');
  }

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
