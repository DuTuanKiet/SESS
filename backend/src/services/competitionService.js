const Competition = require('../models/Competition');
const Project = require('../models/Project');
const EvaluationRound = require('../models/EvaluationRound');
const HumanEvaluation = require('../models/HumanEvaluation');
const ApiError = require('../utils/apiError');
const { buildPagination } = require('../utils/pagination');
const { escapeRegex } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ENTITIES } = require('../utils/constants');

function fmtDate(d) {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleDateString('vi-VN');
}

function toStatus(round) {
  if (round.status === 'CLOSED' || round.isPublished === false) return 'ended';
  const now = Date.now();
  const open = round.submissionOpenAt ? new Date(round.submissionOpenAt).getTime() : null;
  const close = round.submissionCloseAt ? new Date(round.submissionCloseAt).getTime() : null;
  if (open && now < open) return 'upcoming';
  if (close && now > close) return 'ended';
  return 'ongoing';
}

function toLevel(round) {
  const t = String(round.stageType || 'OTHER').toUpperCase();
  if (t === 'PRELIM') return 'faculty';
  if (t === 'SEMI') return 'university';
  if (t === 'FINAL') return 'ministry';
  return 'university';
}

async function countProjectsForRound(roundId) {
  try {
    const ids = await HumanEvaluation.distinct('projectId', { evaluationRoundId: roundId });
    return Array.isArray(ids) ? ids.length : 0;
  } catch {
    return 0;
  }
}

const competitionService = {
  /**
   * GET /api/v1/competitions
   * Ưu tiên đọc từ Competition (isPublic, khác DRAFT); fallback EvaluationRound khi chưa có bản ghi.
   */
  list: async (query = {}) => {
    const hasCompetition = (await Competition.estimatedDocumentCount()) > 0;
    if (hasCompetition) {
      const filter = { isPublic: true, status: { $ne: 'DRAFT' } };
      if (query.status) filter.status = String(query.status).toUpperCase();
      if (query.level) filter.level = String(query.level).toUpperCase();
      if (query.search || query.q) {
        const rx = new RegExp(escapeRegex(String(query.search || query.q)), 'i');
        filter.$or = [{ name: rx }, { code: rx }, { slug: rx }];
      }
      const comps = await Competition.find(filter).sort({ createdAt: -1 }).lean();
      const items = [];
      for (const c of comps) {
        const teamCount = await Project.countDocuments({ competitionId: String(c._id) });
        const totalPrize = (c.prizes || []).reduce((s, p) => s + (Number(p.cashAmount) || 0), 0);
        items.push({
          id: String(c._id),
          title: c.name,
          description: c.description || '',
          status: String(c.status || '').toLowerCase(),
          level: c.level ? String(c.level).toLowerCase() : toLevel(c),
          bannerUrl: c.bannerUrl || '',
          prizes: c.prizes || [],
          categories: c.categories || [],
          registrationOpenAt: c.registrationOpenAt,
          registrationCloseAt: c.registrationCloseAt,
          votingOpenAt: c.votingOpenAt,
          votingCloseAt: c.votingCloseAt,
          resultAnnouncedAt: c.resultAnnouncedAt,
          teamCount,
          totalPrizeText: totalPrize ? totalPrize.toLocaleString('vi-VN') + ' VND' : '',
          milestones: {
            proposal: fmtDate(c.registrationOpenAt),
            semifinal: fmtDate(c.registrationCloseAt),
            final: fmtDate(c.resultAnnouncedAt),
          },
          stageType: c.stageType || undefined,
          roundNumber: c.roundNumber,
        });
      }
      const order = { open: 0, judging: 1, upcoming: 2, completed: 3 };
      items.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || new Date(b.registrationOpenAt || 0) - new Date(a.registrationOpenAt || 0));
      return items;
    }

    const filter = { isPublished: true, isActive: true };
    if (query.status) filter.status = query.status;
    if (query.stageType) filter.stageType = query.stageType;

    const rounds = await EvaluationRound.find(filter).sort({ roundNumber: -1, createdAt: -1 }).lean();
    const items = [];
    for (const r of rounds) {
      const teamCount = await countProjectsForRound(r._id);
      items.push({
        id: String(r._id),
        title: r.roundName,
        description: r.description || '',
        status: toStatus(r),
        level: toLevel(r),
        teamCount,
        milestones: {
          proposal: fmtDate(r.submissionOpenAt),
          semifinal: fmtDate(r.submissionCloseAt),
          final: fmtDate(r.scoringCloseAt || r.scoringOpenAt),
        },
        stageType: r.stageType,
        roundNumber: r.roundNumber,
      });
    }
    return items;
  },

  /**
   * GET /api/v1/competitions/stats
   * Ưu tiên Competition (isPublic, khác DRAFT); fallback EvaluationRound.
   */
  getStats: async () => {
    const hasCompetition = (await Competition.estimatedDocumentCount()) > 0;
    if (hasCompetition) {
      const comps = await Competition.find({ isPublic: true, status: { $ne: 'DRAFT' } }).lean();
      const map = { upcoming: 0, open: 0, judging: 0, completed: 0, archived: 0 };
      for (const c of comps) {
        const s = String(c.status || '').toLowerCase();
        if (map[s] !== undefined) map[s] += 1;
      }
      return {
        total: comps.length,
        ongoing: (map.upcoming || 0) + (map.open || 0) + (map.judging || 0),
        upcoming: map.upcoming || 0,
        ended: (map.completed || 0) + (map.archived || 0),
      };
    }

    const rounds = await EvaluationRound.find({ isPublished: true, isActive: true }).lean();
    const statuses = rounds.map((r) => toStatus(r));
    const ongoing = statuses.filter((s) => s === 'ongoing').length;
    const upcoming = statuses.filter((s) => s === 'upcoming').length;
    return {
      total: rounds.length,
      ongoing,
      upcoming,
      ended: statuses.filter((s) => s === 'ended').length,
    };
  },

  /**
   * GET /api/v1/competitions/:id
   * Ưu tiên Competition (isPublic, khác DRAFT); fallback EvaluationRound.
   */
  getById: async (id) => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const hasCompetition = (await Competition.estimatedDocumentCount()) > 0;
    if (hasCompetition) {
      const c = await Competition.findOne({ _id: id, isPublic: true, status: { $ne: 'DRAFT' } }).lean();
      if (!c) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
      const teamCount = await Project.countDocuments({ competitionId: String(c._id) });
      const totalPrize = (c.prizes || []).reduce((s, p) => s + (Number(p.cashAmount) || 0), 0);
      return {
        id: String(c._id),
        title: c.name,
        description: c.description || '',
        rules: c.rules || '',
        status: String(c.status || '').toLowerCase(),
        level: c.level ? String(c.level).toLowerCase() : toLevel(c),
        bannerUrl: c.bannerUrl || '',
        prizes: c.prizes || [],
        categories: c.categories || [],
        registrationOpenAt: c.registrationOpenAt,
        registrationCloseAt: c.registrationCloseAt,
        votingOpenAt: c.votingOpenAt,
        votingCloseAt: c.votingCloseAt,
        resultAnnouncedAt: c.resultAnnouncedAt,
        teamCount,
        totalPrizeText: totalPrize ? totalPrize.toLocaleString('vi-VN') + ' VND' : '',
        milestones: {
          proposal: fmtDate(c.registrationOpenAt),
          semifinal: fmtDate(c.registrationCloseAt),
          final: fmtDate(c.resultAnnouncedAt),
        },
        stageType: c.stageType || undefined,
        roundNumber: c.roundNumber,
      };
    }

    const r = await EvaluationRound.findOne({ _id: id, isPublished: true, isActive: true }).lean();
    if (!r) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const teamCount = await countProjectsForRound(r._id);
    return {
      id: String(r._id),
      title: r.roundName,
      description: r.description || '',
      status: toStatus(r),
      level: toLevel(r),
      teamCount,
      milestones: {
        proposal: fmtDate(r.submissionOpenAt),
        semifinal: fmtDate(r.submissionCloseAt),
        final: fmtDate(r.scoringCloseAt || r.scoringOpenAt),
      },
      stageType: r.stageType,
      roundNumber: r.roundNumber,
    };
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions
   * Lọc status/season/keyword + phân trang.
   */
  listAdmin: async (query = {}) => {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.season) filter.season = query.season;
    if (query.keyword) {
      const rx = new RegExp(escapeRegex(query.keyword), 'i');
      filter.$or = [{ name: rx }, { code: rx }];
    }

    const [items, total] = await Promise.all([
      Competition.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Competition.countDocuments(filter),
    ]);

    for (const c of items) { c.roundsCount = await EvaluationRound.countDocuments({ competitionId: c._id }); c.projectsCount = await Project.countDocuments({ competitionId: String(c._id) }); }
    return { items, pagination: buildPagination({ page, limit, total }) };
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/:id
   */
  getAdminById: async (id) => {
    const competition = await Competition.findById(id).lean();
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const rounds = await EvaluationRound.find({ competitionId: id }).sort({ roundNumber: 1 }).lean();
    return { ...competition, rounds, awards: Array.isArray(competition.awards) ? competition.awards : [], evaluationRounds: rounds };
  },

  /**
   * ADMIN - POST /api/v1/admin/competitions
   */
  create: async (payload = {}, actor) => {
    const code = String(payload.code || '').trim().toUpperCase();
    if (!code) throw ApiError.badRequest('Mã cuộc thi là bắt buộc', 'MISSING_FIELD');
    if (await Competition.exists({ code })) {
      throw ApiError.conflict('Mã cuộc thi đã tồn tại', 'COMPETITION_CODE_EXISTS');
    }
    validateCompetitionDates(payload);

    const competition = await Competition.create({
      ...payload,
      code,
      createdBy: actor?._id ?? actor ?? null,
      updatedBy: actor?._id ?? actor ?? null,
    });

    await logAuditAction({
      actor,
      action: 'CREATE_COMPETITION',
      targetEntity: AUDIT_ENTITIES.COMPETITIONS,
      targetId: competition._id,
      newValues: { code: competition.code, name: competition.name, status: competition.status },
    });

    return competition;
  },

  /**
   * ADMIN - PUT /api/v1/admin/competitions/:id
   */
  update: async (id, payload = {}, actor) => {
    const existing = await Competition.findById(id);
    if (!existing) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    validateCompetitionDates({ ...existing.toObject(), ...payload });

    const allowed = [
      'code', 'name', 'slug', 'season', 'description', 'rules', 'categories', 'prizes',
      'registrationOpenAt', 'registrationCloseAt', 'votingOpenAt', 'votingCloseAt',
      'resultAnnouncedAt', 'isPublic', 'bannerUrl',
    ];
    for (const field of allowed) {
      if (payload[field] !== undefined) existing.set(field, payload[field]);
    }
    existing.updatedBy = actor?._id ?? actor ?? null;
    await existing.save();

    await logAuditAction({
      actor,
      action: 'UPDATE_COMPETITION',
      targetEntity: AUDIT_ENTITIES.COMPETITIONS,
      targetId: existing._id,
      oldValues: { status: existing.status },
      newValues: { code: existing.code, name: existing.name, status: existing.status },
    });

    return existing;
  },

  /**
   * ADMIN - PATCH /api/v1/admin/competitions/:id/status
   */
  updateStatus: async (id, { status, reason } = {}, actor) => {
    const competition = await Competition.findById(id);
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    if (competition.status === 'ARCHIVED') {
      throw ApiError.conflict('Không thể chuyển trạng thái cuộc thi đã lưu trữ', 'COMPETITION_ARCHIVED');
    }

    const previousStatus = competition.status;
    competition.status = status;
    competition.updatedBy = actor?._id ?? actor ?? null;
    await competition.save();

    await logAuditAction({
      actor,
      action: 'CHANGE_COMPETITION_STATUS',
      targetEntity: AUDIT_ENTITIES.COMPETITIONS,
      targetId: competition._id,
      oldValues: { status: previousStatus },
      newValues: { status },
      reason,
    });

    return competition;
  },

  /** ADMIN - Lich sua danh sach vong thi cua mot cuoc thi */
  async listCompetitionRounds(competitionId) {
    if (!/^[0-9a-fA-F]{24}$/.test(competitionId)) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    return EvaluationRound.find({ competitionId }).sort({ roundNumber: 1, createdAt: 1 }).lean();
  },

  /** ADMIN - Tao moi vong thi cho cuoc thi */
  async createCompetitionRound(competitionId, payload = {}, actor) {
    if (!/^[0-9a-fA-F]{24}$/.test(competitionId)) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const competition = await Competition.findById(competitionId);
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const roundNumber = Number(payload.roundNumber);
    const dup = await EvaluationRound.findOne({ competitionId, roundNumber }).lean();
    if (dup) throw ApiError.conflict('Thu tu vong da ton tai trong cuoc thi nay', 'ROUND_NUMBER_DUPLICATE');
    const toDate = (v) => { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
    const submissionOpenAt = toDate(payload.submissionOpenAt);
    const submissionCloseAt = toDate(payload.submissionCloseAt);
    const scoringCloseAt = toDate(payload.scoringCloseAt);
    if (submissionOpenAt && submissionCloseAt && !(submissionOpenAt < submissionCloseAt)) throw ApiError.badRequest('submissionOpenAt phai truoc submissionCloseAt', 'INVALID_ROUND_TIMES');
    if (submissionCloseAt && scoringCloseAt && !(submissionCloseAt < scoringCloseAt)) throw ApiError.badRequest('submissionCloseAt phai truoc scoringCloseAt', 'INVALID_ROUND_TIMES');
    const round = await EvaluationRound.create({
      competitionId,
      roundNumber,
      roundName: String(payload.roundName || '').trim(),
      stageType: payload.stageType || 'OTHER',
      status: payload.status === 'CLOSED' ? 'CLOSED' : 'OPEN',
      submissionOpenAt,
      submissionCloseAt,
      scoringOpenAt: toDate(payload.scoringOpenAt),
      scoringCloseAt,
      rubricName: String(payload.rubricName || '').trim(),
      description: String(payload.description || '').trim(),
      createdBy: actor?._id ?? actor ?? null,
      updatedBy: actor?._id ?? actor ?? null,
    });
    await logAuditAction({ actor, action: 'CREATE_COMPETITION_ROUND', targetEntity: AUDIT_ENTITIES.EVALUATION_ROUNDS, targetId: round._id, newValues: { competitionId, roundNumber: round.roundNumber, roundName: round.roundName, status: round.status } });
    return round.toObject ? round.toObject() : round;
  },

  /** ADMIN - Cap nhat vong thi */
  async updateCompetitionRound(competitionId, roundId, payload = {}, actor) {
    const round = await EvaluationRound.findById(roundId);
    if (!round) throw ApiError.notFound('Khong tim thay vong thi', 'EVALUATION_ROUND_NOT_FOUND');
    if (String(round.competitionId) !== String(competitionId)) throw ApiError.notFound('Vong thi khong thuoc cuoc thi nay', 'ROUND_NOT_BELONG_TO_COMPETITION');
    if (payload.roundNumber !== undefined && Number(payload.roundNumber) !== round.roundNumber) {
      const dup = await EvaluationRound.findOne({ competitionId, roundNumber: Number(payload.roundNumber), _id: { $ne: round._id } }).lean();
      if (dup) throw ApiError.conflict('Thu tu vong da ton tai trong cuoc thi nay', 'ROUND_NUMBER_DUPLICATE');
    }
    const old = round.toObject ? round.toObject() : { ...round };
    const settable = ['roundName', 'stageType', 'description', 'rubricName'];
    for (const f of settable) if (payload[f] !== undefined) round[f] = payload[f];
    if (payload.roundNumber !== undefined) round.roundNumber = Number(payload.roundNumber);
    if (payload.status !== undefined) round.status = payload.status === 'CLOSED' ? 'CLOSED' : 'OPEN';
    const toDate = (v) => { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
    for (const f of ['submissionOpenAt', 'submissionCloseAt', 'scoringOpenAt', 'scoringCloseAt']) {
      if (payload[f] !== undefined) round[f] = toDate(payload[f]);
    }
    round.updatedBy = actor?._id ?? actor ?? null;
    await round.save();
    await logAuditAction({ actor, action: 'UPDATE_COMPETITION_ROUND', targetEntity: AUDIT_ENTITIES.EVALUATION_ROUNDS, targetId: round._id, oldValues: { status: old.status, roundName: old.roundName }, newValues: { status: round.status, roundName: round.roundName } });
    return round.toObject ? round.toObject() : round;
  },

  /** ADMIN - Xoa vong thi */
  async deleteCompetitionRound(competitionId, roundId, actor) {
    const round = await EvaluationRound.findById(roundId);
    if (!round) throw ApiError.notFound('Khong tim thay vong thi', 'EVALUATION_ROUND_NOT_FOUND');
    if (String(round.competitionId) !== String(competitionId)) throw ApiError.notFound('Vong thi khong thuoc cuoc thi nay', 'ROUND_NOT_BELONG_TO_COMPETITION');
    await EvaluationRound.deleteOne({ _id: roundId });
    await logAuditAction({ actor, action: 'DELETE_COMPETITION_ROUND', targetEntity: AUDIT_ENTITIES.EVALUATION_ROUNDS, targetId: roundId });
    return { deleted: true };
  },

  /** ADMIN - Lich sua danh sach giai thuong cua cuoc thi */
  async listCompetitionAwards(competitionId) {
    if (!/^[0-9a-fA-F]{24}$/.test(competitionId)) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const competition = await Competition.findById(competitionId).lean();
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    return Array.isArray(competition.awards) ? competition.awards : [];
  },

  /** ADMIN - Tao moi giai thuong */
  async createCompetitionAward(competitionId, payload = {}, actor) {
    const competition = await Competition.findById(competitionId);
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const award = { rank: String(payload.rank || '').trim(), quantity: Number(payload.quantity) || 1, cashAmount: payload.cashAmount !== undefined ? Number(payload.cashAmount) : 0, perk: String(payload.perk || '').trim() };
    competition.awards.push(award);
    competition.updatedBy = actor?._id ?? actor ?? null;
    await competition.save();
    const saved = competition.awards[competition.awards.length - 1];
    await logAuditAction({ actor, action: 'CREATE_COMPETITION_AWARD', targetEntity: AUDIT_ENTITIES.COMPETITIONS, targetId: competition._id, newValues: saved.toObject ? saved.toObject() : award });
    return saved.toObject ? saved.toObject() : award;
  },

  /** ADMIN - Cap nhat giai thuong */
  async updateCompetitionAward(competitionId, awardId, payload = {}, actor) {
    const competition = await Competition.findById(competitionId);
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const award = competition.awards.id(awardId);
    if (!award) throw ApiError.notFound('Khong tim thay giai thuong', 'AWARD_NOT_FOUND');
    const old = award.toObject ? award.toObject() : { ...award };
    if (payload.rank !== undefined) award.rank = String(payload.rank).trim();
    if (payload.quantity !== undefined) award.quantity = Number(payload.quantity) || 1;
    if (payload.cashAmount !== undefined) award.cashAmount = Number(payload.cashAmount) || 0;
    if (payload.perk !== undefined) award.perk = String(payload.perk || '').trim();
    competition.updatedBy = actor?._id ?? actor ?? null;
    await competition.save();
    await logAuditAction({ actor, action: 'UPDATE_COMPETITION_AWARD', targetEntity: AUDIT_ENTITIES.COMPETITIONS, targetId: competition._id, oldValues: old, newValues: award.toObject ? award.toObject() : award });
    return award.toObject ? award.toObject() : award;
  },

  /** ADMIN - Xoa giai thuong */
  async deleteCompetitionAward(competitionId, awardId, actor) {
    const competition = await Competition.findById(competitionId);
    if (!competition) throw ApiError.notFound('Khong tim thay cuoc thi', 'COMPETITION_NOT_FOUND');
    const award = competition.awards.id(awardId);
    if (!award) throw ApiError.notFound('Khong tim thay giai thuong', 'AWARD_NOT_FOUND');
    competition.awards.id(awardId).deleteOne();
    competition.updatedBy = actor?._id ?? actor ?? null;
    await competition.save();
    await logAuditAction({ actor, action: 'DELETE_COMPETITION_AWARD', targetEntity: AUDIT_ENTITIES.COMPETITIONS, targetId: competition._id });
    return { deleted: true };
  },
};

const COMPETITION_STATUSES = ['DRAFT', 'UPCOMING', 'OPEN', 'JUDGING', 'COMPLETED', 'ARCHIVED'];

/** Kiểm tra thứ tự ngày mở/đóng hợp lệ của cuộc thi. */
function validateCompetitionDates(payload = {}) {
  const pairs = [
    ['registrationOpenAt', 'registrationCloseAt'],
    ['votingOpenAt', 'votingCloseAt'],
  ];
  for (const [openKey, closeKey] of pairs) {
    const open = payload[openKey];
    const close = payload[closeKey];
    if (open && close && new Date(open).getTime() >= new Date(close).getTime()) {
      throw ApiError.badRequest(`"${openKey}" phải trước "${closeKey}"`, 'INVALID_DATE_RANGE');
    }
  }
}

module.exports = {
  list: competitionService.list,
  getStats: competitionService.getStats,
  getById: competitionService.getById,
  listAdmin: competitionService.listAdmin,
  getAdminById: competitionService.getAdminById,
  createCompetition: competitionService.create,
  updateCompetition: competitionService.update,
  updateCompetitionStatus: competitionService.updateStatus,
  listCompetitionRounds: competitionService.listCompetitionRounds,
  createCompetitionRound: competitionService.createCompetitionRound,
  updateCompetitionRound: competitionService.updateCompetitionRound,
  deleteCompetitionRound: competitionService.deleteCompetitionRound,
  listCompetitionAwards: competitionService.listCompetitionAwards,
  createCompetitionAward: competitionService.createCompetitionAward,
  updateCompetitionAward: competitionService.updateCompetitionAward,
  deleteCompetitionAward: competitionService.deleteCompetitionAward,
  validateCompetitionDates,
  COMPETITION_STATUSES,
};
