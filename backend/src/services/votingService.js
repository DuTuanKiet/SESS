const crypto = require('node:crypto');
const env = require('../config/env');
const VotingCampaign = require('../models/VotingCampaign');
const ProjectVote = require('../models/ProjectVote');
const Project = require('../models/Project');
const User = require('../models/User');
const Competition = require('../models/Competition');
const ApiError = require('../utils/apiError');
const { buildPagination } = require('../utils/pagination');
const { escapeRegex } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { slugify } = require('../utils/slugify');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const { assertRequired, assertOptionalString, assertObjectId } = require('../utils/validation');

/** Salt dùng để hash voterKey (tránh rainbow table) */
const VOTER_KEY_SALT = env.voteHashSalt;
const ALL_CATEGORY_LABEL = 'Tất cả hạng mục';

const isObjectIdLike = (value) => typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);

/** Hash chuỗi nhận diện người bình chọn (IP + User-Agent) */
const hashVoterKey = (raw) =>
  crypto.createHash('sha256').update(`${VOTER_KEY_SALT}|${raw}`).digest('hex');

/** Lấy IP thực tế của client (ưu tiên X-Forwarded-For khi chạy sau reverse proxy) */
const resolveClientIp = (req) => {
  const forwarded = req?.headers?.['x-forwarded-for'];
  return (
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') || req?.ip || 'unknown'
  );
};

/** IP đã băm (pseudonymous) - dùng để truy vết lạm dụng mà không lưu IP thô */
const resolveIpHash = (req) => hashVoterKey(`ip|${resolveClientIp(req)}`);

/** Lấy định danh người bình chọn: userId nếu đã đăng nhập, nếu không thì hash(IP + UA) */
const resolveVoterKey = (req) => {
  if (req?.user?.id) return `user:${req.user.id}`;

  const userAgent = req?.headers?.['user-agent'] || 'unknown';

  return `anon:${hashVoterKey(`${resolveClientIp(req)}|${userAgent}`)}`;
};

const findCampaignForProject = async (projectId) =>
  VotingCampaign.findOne({ projectIds: projectId, isPublic: true, status: { $ne: 'DRAFT' } }).lean();

const assertCampaignVotable = (campaign, { now = new Date() } = {}) => {
  if (!campaign) return;
  if (campaign.status !== 'ACTIVE') {
    throw ApiError.conflict('Cuộc bình chọn hiện không mở.', 'VOTING_CAMPAIGN_NOT_ACTIVE');
  }
  if (campaign.startAt && now < new Date(campaign.startAt)) {
    throw ApiError.conflict('Cuộc bình chọn chưa bắt đầu.', 'VOTING_CAMPAIGN_NOT_STARTED');
  }
  if (campaign.endAt && now > new Date(campaign.endAt)) {
    throw ApiError.conflict('Cuộc bình chọn đã kết thúc.', 'VOTING_CAMPAIGN_ENDED');
  }
};

const assertWithinVoteLimit = async (campaign, voterKey) => {
  const max = campaign?.maxVotesPerVoter;
  if (!max || max < 1) return;
  const total = await ProjectVote.countDocuments({ voterKey, projectId: { $in: campaign.projectIds } });
  if (total >= max) {
    throw ApiError.conflict(
      `Bạn đã sử dụng hết ${max} lượt bình chọn cho cuộc bình chọn này.`,
      'VOTE_LIMIT_EXCEEDED',
    );
  }
};

/**
 * Ghi nhận 1 lượt bình chọn công khai.
 * Đã được bảo vệ bởi: reCAPTCHA v3 (middleware) + rate limit Redis (middleware).
 */
const castVote = async ({ projectId, voterKey, option, comment, recaptchaScore, recaptchaAction, ipHash, req }) => {
  assertRequired(option, 'option');

  // Kiểm tra dự án tồn tại và đang mở bình chọn (DRAFT/NEED_REVISION/APPROVED)
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }

  const campaign = await findCampaignForProject(projectId);
  assertCampaignVotable(campaign);

  // Dự án bị khóa bình chọn -> từ chối ngay
  if (campaign?.lockedProjectIds?.some((id) => String(id) === String(projectId))) {
    throw ApiError.conflict('Dự án này đã bị khóa bình chọn, không thể bình chọn.', 'PROJECT_VOTE_LOCKED');
  }

  await assertWithinVoteLimit(campaign, voterKey);

  const normalizedOption = String(option).trim();
  const normalizedComment = assertOptionalString(comment, 'comment', 1000) ?? '';

  // Xác định người dùng đã đăng nhập (nếu có) để liên kết email Gmail vào phiếu
  const voterUserId = req?.user?.id ? req.user.id : null;
  const voterUserEmail = voterUserId ? (req.user.email || '') : '';

  // Chống vote trùng: unique index (projectId + voterKey)
  const existingVote = await ProjectVote.findOne({ projectId, voterKey }).lean();
  if (existingVote) {
    throw ApiError.conflict(
      'Bạn đã bình chọn cho dự án này rồi. Mỗi người chỉ được bình chọn 1 lần.',
      'ALREADY_VOTED',
    );
  }

  let vote;
  try {
    vote = await ProjectVote.create({
      projectId,
      voterKey,
      userId: voterUserId || undefined,
      voterEmail: voterUserEmail || '',
      option: normalizedOption,
      comment: normalizedComment,
      recaptchaScore: recaptchaScore ?? 0,
      recaptchaAction: recaptchaAction ?? '',
      ipHash: ipHash ?? (req ? resolveIpHash(req) : ''),
    });
  } catch (error) {
    // Unique index (projectId + voterKey) là lớp bảo vệ cuối cùng khi có nhiều
    // request song song cùng lúc (bot gửi nhanh) -> trả 409 thay vì 500.
    if (error?.code === 11000) {
      throw ApiError.conflict(
        'Bạn đã bình chọn cho dự án này rồi. Mỗi người chỉ được bình chọn 1 lần.',
        'ALREADY_VOTED',
      );
    }
    throw error;
  }

  await logAuditAction({
    actor: req?.user,
    action: AUDIT_ACTIONS.CAST_PUBLIC_VOTE,
    targetEntity: AUDIT_ENTITIES.PROJECT_VOTES,
    targetId: vote._id,
    newValues: {
      voteId: vote._id,
      projectCode: project.code,
      option: normalizedOption,
      recaptchaScore: recaptchaScore ?? 0,
      recaptchaAction: recaptchaAction ?? '',
    },
    req,
  });

  return { vote, project };
};

/** Tổng hợp kết quả bình chọn của 1 dự án (nhóm theo lựa chọn) */
const getVoteSummary = async ({ projectId }) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }

  const votes = await ProjectVote.find({ projectId }).select('option').lean();
  const tally = votes.reduce((acc, vote) => {
    acc[vote.option] = (acc[vote.option] ?? 0) + 1;
    return acc;
  }, {});

  const total = votes.length;

  const results = Object.entries(tally)
    .map(([option, count]) => ({
      option,
      count,
      percentage: total > 0 ? Number(((count / total) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    project: { id: project.id, code: project.code, title: project.title },
    total,
    results,
  };
};

/** Lấy chi tiết các lượt bình chọn (dành cho Admin/Ban tổ chức) */
const listVotes = async ({ projectId, page = 1, limit = 50 }) => {
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [votes, total] = await Promise.all([
    ProjectVote.find({ projectId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    ProjectVote.countDocuments({ projectId }),
  ]);

  return {
    votes,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalRecords: total,
    },
  };
};

const generateSlug = (title) => {
  const base = slugify(title);
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base}-${suffix}`;
};

const validateCampaignDates = (payload) => {
  const start = payload.startAt;
  const end = payload.endAt;
  if (start && end && new Date(start).getTime() >= new Date(end).getTime()) {
    throw ApiError.badRequest('"startAt" phải trước "endAt"', 'INVALID_DATE_RANGE');
  }
};

// Chặn mở 2 chiến dịch bình chọn đang hoạt động (ACTIVE) cho cùng 1 cuộc thi
const assertNoCompetingActiveCampaign = async ({ competitionId, excludeId } = {}) => {
  if (!competitionId) return;
  const filter = { competitionId, status: 'ACTIVE' };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await VotingCampaign.findOne(filter).lean();
  if (existing) {
    throw ApiError.conflict(
      'Cuộc thi này đã có một chiến dịch bình chọn đang hoạt động. Hãy đóng chiến dịch cũ trước khi mở chiến dịch mới.',
      'ACTIVE_CAMPAIGN_EXISTS',
      { competitionId, existingCampaignId: existing._id },
    );
  }
};

const listAdminVotingCampaigns = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.voteType) filter.voteType = query.voteType;
  if (query.competitionId) filter.competitionId = query.competitionId;
  if (query.isPublic !== undefined) filter.isPublic = query.isPublic === 'true' || query.isPublic === true;
  if (query.keyword) {
    const rx = new RegExp(escapeRegex(query.keyword), 'i');
    filter.$or = [{ title: rx }, { slug: rx }];
  }

  const [items, total] = await Promise.all([
    VotingCampaign.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    VotingCampaign.countDocuments(filter),
  ]);

  // Đảm bảo trường số người tham gia & tổng phiếu luôn có giá trị nhất quán (đánh distinct theo định danh
  // Gmail/User: ưu tiên voterEmail, sau đó userId, cuối cùng voterKey -> tránh sai sót "0 người vs 57 phiếu").
  const enriched = await Promise.all(
    items.map(async (campaign) => {
      const projectIds = (campaign.projectIds || []).map((id) => id._id || id);
      let totalVoters = 0;
      let totalVotes = 0;
      if (projectIds.length) {
        const voteStats = await ProjectVote.aggregate([
          { $match: { projectId: { $in: projectIds } } },
          {
            $group: {
              _id: null,
              totalVotes: { $sum: 1 },
              uniqueVoters: {
                $addToSet: {
                  $cond: [
                    { $ne: ['$voterEmail', ''] },
                    '$voterEmail',
                    { $cond: [{ $ne: ['$userId', null] }, { $toString: '$userId' }, '$voterKey'] },
                  ],
                },
              },
            },
          },
        ]);
        if (voteStats[0]) {
          totalVotes = voteStats[0].totalVotes || 0;
          totalVoters = Array.isArray(voteStats[0].uniqueVoters) ? voteStats[0].uniqueVoters.length : 0;
        }
      }
      return {
        ...campaign,
        totalVoters,
        totalVotes,
        votes24h: 0,
      };
    }),
  );

  return { items: enriched, pagination: buildPagination({ page, limit, total }) };
};

const createVotingCampaign = async (payload = {}, actor) => {
  validateCampaignDates(payload);

  const slug = payload.slug?.trim() || generateSlug(payload.title);
  if (await VotingCampaign.exists({ slug })) {
    throw ApiError.conflict('Slug đã tồn tại, vui lòng chọn slug khác', 'SLUG_EXISTS');
  }

  if (payload.competitionId) {
    const comp = await Competition.findById(payload.competitionId);
    if (!comp) throw ApiError.notFound('Không tìm thấy cuộc thi', 'COMPETITION_NOT_FOUND');
  }

  if (payload.status === 'ACTIVE') {
    await assertNoCompetingActiveCampaign({ competitionId: payload.competitionId });
  }

  const campaign = await VotingCampaign.create({
    ...payload,
    slug,
    createdBy: actor?._id ?? actor ?? null,
    updatedBy: actor?._id ?? actor ?? null,
  });

  await logAuditAction({
    actor,
    action: 'CREATE_VOTING_CAMPAIGN',
    targetEntity: AUDIT_ENTITIES.COMPETITIONS,
    targetId: campaign._id,
    newValues: { title: campaign.title, slug: campaign.slug, status: campaign.status },
  });

  return campaign;
};

const updateVotingCampaign = async (id, payload = {}, actor) => {
  assertObjectId(id, 'id');
  const existing = await VotingCampaign.findById(id);
  if (!existing) throw ApiError.notFound('Không tìm thấy chiến dịch bình chọn', 'VOTING_CAMPAIGN_NOT_FOUND');

  validateCampaignDates({ ...existing.toObject(), ...payload });

  const allowed = [
    'title', 'slug', 'description', 'competitionId', 'projectIds', 'voteType',
    'startAt', 'endAt', 'maxVotesPerVoter', 'showRealtimeResults', 'isPublic',
  ];
  for (const field of allowed) {
    if (payload[field] !== undefined) existing.set(field, payload[field]);
  }
  existing.updatedBy = actor?._id ?? actor ?? null;
  await existing.save();

  await logAuditAction({
    actor,
    action: 'UPDATE_VOTING_CAMPAIGN',
    targetEntity: AUDIT_ENTITIES.COMPETITIONS,
    targetId: existing._id,
    oldValues: { title: existing.title, status: existing.status },
    newValues: { title: existing.title, status: existing.status },
  });

  return existing;
};

const updateVotingCampaignStatus = async (id, { status, reason } = {}, actor) => {
  assertObjectId(id, 'id');
  const campaign = await VotingCampaign.findById(id);
  if (!campaign) throw ApiError.notFound('Không tìm thấy chiến dịch bình chọn', 'VOTING_CAMPAIGN_NOT_FOUND');

  if (campaign.status === 'CLOSED') {
    throw ApiError.conflict('Không thể chuyển trạng thái chiến dịch đã đóng', 'VOTING_CAMPAIGN_CLOSED');
  }

  if (status === 'ACTIVE' && campaign.status !== 'ACTIVE') {
    await assertNoCompetingActiveCampaign({ competitionId: campaign.competitionId, excludeId: campaign._id });
  }

  const previousStatus = campaign.status;
  campaign.status = status;
  campaign.updatedBy = actor?._id ?? actor ?? null;
  await campaign.save();

    await logAuditAction({
      actor,
      action: 'UPDATE_VOTING_CAMPAIGN_STATUS',
    targetEntity: AUDIT_ENTITIES.COMPETITIONS,
    targetId: campaign._id,
    oldValues: { status: previousStatus },
    newValues: { status },
    reason,
  });

  return campaign;
};

const decorateProjectVoteCount = async (projects, { hideCounts = false } = {}) => {
  const ids = projects.map((p) => p._id);
  const counts = await ProjectVote.aggregate([
    { $match: { projectId: { $in: ids } } },
    { $group: { _id: '$projectId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return projects.map((p) => {
    const obj = p.toObject ? p.toObject() : { ...p };
    obj.voteCount = hideCounts ? null : countMap.get(String(p._id)) ?? 0;
    return obj;
  });
};

const listPublicCampaigns = async (query = {}) => {
  const page = Number(query.page) || 1;
  const limit = Math.min(100, Number(query.limit) || 20);

  const filter = { isPublic: true, status: { $ne: 'DRAFT' } };
  if (query.status) filter.status = query.status;
  if (query.voteType) filter.voteType = query.voteType;

  const [campaigns, total] = await Promise.all([
    VotingCampaign.find(filter)
      .populate('competitionId', 'code name season')
      .sort({ startAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    VotingCampaign.countDocuments(filter),
  ]);

  const decorated = await Promise.all(
    campaigns.map(async (campaign) => {
      const projects = await Project.find({ _id: { $in: campaign.projectIds } })
        .select('title name code category field submissionRounds')
        .lean();
      const projectIds = projects.map((p) => p._id);
      const voteCounts = await ProjectVote.aggregate([
        { $match: { projectId: { $in: projectIds } } },
        { $group: { _id: '$projectId', count: { $sum: 1 } } },
      ]);
      const voteCountMap = new Map(voteCounts.map((v) => [String(v._id), v.count]));

      const extractPosterUrl = (project) => {
        const rounds = project.submissionRounds || [];
        if (!rounds.length) return '';
        const latestRound = rounds.reduce((latest, r) => (r.roundNumber > latest.roundNumber ? r : latest), rounds[0]);
        return latestRound?.items?.poster?.url || '';
      };

      const projectCount = projects.length;
      const totalVotes = Array.from(voteCountMap.values()).reduce((sum, c) => sum + c, 0);
      return {
        id: String(campaign._id),
        name: campaign.title,
        description: campaign.description,
        status: campaign.status,
        slug: campaign.slug,
        competitionId: campaign.competitionId ? String(campaign.competitionId?._id || campaign.competitionId) : null,
        competitionCode: campaign.competitionId?.code || '',
        competitionName: campaign.competitionId?.name || '',
        competitionSeason: campaign.competitionId?.season || '',
        startDate: campaign.startAt,
        endDate: campaign.endAt,
        projects: projects.map((p) => ({
          id: String(p._id),
          code: p.code,
          title: p.title || p.name,
          category: p.category || p.field,
          voteCount: voteCountMap.get(String(p._id)) || 0,
          poster: extractPosterUrl(p),
        })),
        projectCount,
        totalVotes,
      };
    }),
  );

  return { items: decorated, pagination: buildPagination({ page, limit, total }) };
};

const findPublicCampaignOrThrow = async (campaignIdOrCompId) => {
  const or = [{ slug: String(campaignIdOrCompId) }];
  if (isObjectIdLike(String(campaignIdOrCompId))) {
    or.unshift({ _id: campaignIdOrCompId }, { competitionId: campaignIdOrCompId });
  }
  const campaign = await VotingCampaign.findOne({
    isPublic: true,
    status: { $ne: 'DRAFT' },
    $or: or,
  })
    .populate('competitionId', 'code name season')
    .lean();
  if (!campaign) {
    throw ApiError.notFound('Không tìm thấy cuộc bình chọn', 'VOTING_CAMPAIGN_NOT_FOUND');
  }
  return campaign;
};

const getPublicCampaignDetail = async (campaignIdOrCompId, { category, keyword } = {}) => {
  const campaign = await findPublicCampaignOrThrow(campaignIdOrCompId);

  const projectFilter = { _id: { $in: campaign.projectIds } };
  if (keyword) {
    const rx = new RegExp(escapeRegex(String(keyword)), 'i');
    projectFilter.$or = [{ title: rx }, { name: rx }, { code: rx }, { category: rx }];
  }

  const projects = await Project.find(projectFilter)
    .select('title name code category field leaderInfo faculty submissionRounds')
    .lean();

  const hideCounts = campaign.showRealtimeResults === false && campaign.status !== 'CLOSED';
  let decorated = await decorateProjectVoteCount(projects, { hideCounts });

  if (category && category !== ALL_CATEGORY_LABEL) {
    decorated = decorated.filter((p) => p.category === category || p.field === category);
  }

  const categories = [...new Set(decorated.map((p) => p.category || p.field).filter(Boolean))];

  const extractPosterUrl = (project) => {
    const rounds = project.submissionRounds || [];
    if (!rounds.length) return '';
    const latestRound = rounds.reduce((latest, r) => (r.roundNumber > latest.roundNumber ? r : latest), rounds[0]);
    return latestRound?.items?.poster?.url || '';
  };

  return {
    id: String(campaign._id),
    name: campaign.title,
    description: campaign.description,
    status: campaign.status,
    slug: campaign.slug,
    competitionId: campaign.competitionId ? String(campaign.competitionId?._id || campaign.competitionId) : null,
    competitionCode: campaign.competitionId?.code || '',
    competitionName: campaign.competitionId?.name || '',
    competitionSeason: campaign.competitionId?.season || '',
    startDate: campaign.startAt,
    endDate: campaign.endAt,
    categories,
    projects: decorated.map((p) => ({
      id: String(p._id),
      code: p.code,
      title: p.title || p.name,
      category: p.category || p.field,
      leader: p.leaderInfo?.fullName || '',
      voteCount: p.voteCount,
      poster: extractPosterUrl(p),
    })),
  };
};

const resolveVoterKeyFromReq = (req) => {
  const header = req?.headers?.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const tokenService = require('./tokenService');
      const payload = tokenService.verifyAccessToken(header.slice(7));
      if (payload?.sub) return `user:${payload.sub}`;
    } catch {
      // fall through to anon key
    }
  }
  return resolveVoterKey(req);
};

const getVotedStatus = async (req, { campaignId, projectId } = {}) => {
  const voterKey = resolveVoterKeyFromReq(req);

  const filter = { voterKey };
  if (projectId) filter.projectId = projectId;
  else if (campaignId) {
    const campaign = await findPublicCampaignOrThrow(campaignId);
    filter.projectId = { $in: campaign.projectIds };
  } else {
    return { votedProjectIds: [], hasVoted: false };
  }

  const votes = await ProjectVote.find(filter).select('projectId').lean();
  const votedProjectIds = [...new Set(votes.map((v) => String(v.projectId)))];
  return { votedProjectIds, hasVoted: votedProjectIds.length > 0 };
};

const getPublicLeaderboard = async ({ campaignId, competitionId, limit = 20 } = {}) => {
  let campaign = null;
  if (campaignId) campaign = await findPublicCampaignOrThrow(campaignId);
  else if (competitionId) campaign = await findPublicCampaignOrThrow(competitionId);

  const topLimit = Math.min(100, Number(limit) || 20);

  let projectIds;
  if (campaign) {
    projectIds = campaign.projectIds;
  } else {
    const projects = await Project.find({}).select('_id').limit(500).lean();
    projectIds = projects.map((p) => p._id);
  }

  const hideCounts = campaign
    ? campaign.showRealtimeResults === false && campaign.status !== 'CLOSED'
    : false;

  const grouped = await ProjectVote.aggregate([
    { $match: { projectId: { $in: projectIds } } },
    { $group: { _id: '$projectId', voteCount: { $sum: 1 } } },
    { $sort: { voteCount: -1 } },
    { $limit: topLimit },
  ]);

  const projects = await Project.find({ _id: { $in: grouped.map((g) => g._id) } })
    .select('title name code category field leaderInfo')
    .lean();
  const projectMap = new Map(projects.map((p) => [String(p._id), p]));

  return grouped.map((g, idx) => {
    const p = projectMap.get(String(g._id));
    return {
      rank: idx + 1,
      projectId: String(g._id),
      code: p?.code,
      title: p?.title || p?.name,
      category: p?.category || p?.field,
      leader: p?.leaderInfo?.fullName || '',
      voteCount: hideCounts ? null : g.voteCount,
    };
  });
};

// Toggle khóa/mở bình chọn cho 1 dự án trong chiến dịch (Admin)
const toggleProjectVoteLock = async ({ campaignId, projectId, locked, actor } = {}) => {
  assertObjectId(campaignId, 'campaignId');
  assertObjectId(projectId, 'projectId');
  const campaign = await VotingCampaign.findById(campaignId);
  if (!campaign) throw ApiError.notFound('Không tìm thấy chiến dịch bình chọn', 'VOTING_CAMPAIGN_NOT_FOUND');

  const pid = String(projectId);
  const has = (campaign.lockedProjectIds || []).some((id) => String(id) === pid);
  const shouldLock = locked === undefined ? !has : Boolean(locked);

  if (shouldLock && !has) {
    campaign.lockedProjectIds = [...(campaign.lockedProjectIds || []), projectId];
  } else if (!shouldLock && has) {
    campaign.lockedProjectIds = (campaign.lockedProjectIds || []).filter((id) => String(id) !== pid);
  }
  campaign.updatedBy = actor?._id ?? actor ?? null;
  await campaign.save();

  await logAuditAction({
    actor,
    action: shouldLock ? 'LOCK_PROJECT_VOTE' : 'UNLOCK_PROJECT_VOTE',
    targetEntity: AUDIT_ENTITIES.PROJECT_VOTES,
    targetId: projectId,
    oldValues: { locked: has },
    newValues: { locked: shouldLock, campaignId },
  });

  return { campaignId, projectId, locked: shouldLock };
};

/** Lấy danh sách người đã bình chọn trong 1 chiến dịch (Admin đối soát minh bạch) */
const getCampaignVoters = async (campaignId, { page = 1, limit = 50, keyword = '' } = {}) => {
  assertObjectId(campaignId, 'campaignId');
  const campaign = await VotingCampaign.findById(campaignId).lean();
  if (!campaign) throw ApiError.notFound('Không tìm thấy chiến dịch bình chọn', 'VOTING_CAMPAIGN_NOT_FOUND');

  const projectIds = (campaign.projectIds || []).map((id) => (id._id ? id._id : id));
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const projectMap = new Map();
  let totalRecords = 0;
  let items = [];

  if (projectIds.length) {
    const projects = await Project.find({ _id: { $in: projectIds } }).select('code title name').lean();
    projects.forEach((p) => projectMap.set(String(p._id), p));

    const match = { projectId: { $in: projectIds } };
    if (keyword) {
      const rx = new RegExp(escapeRegex(keyword), 'i');
      match.$or = [{ voterEmail: rx }];
    }

    const [votes, totalRecordsRaw] = await Promise.all([
      ProjectVote.find(match).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      ProjectVote.countDocuments(match),
    ]);
    totalRecords = totalRecordsRaw;

    const userIds = [...new Set(votes.filter((v) => v.userId).map((v) => String(v.userId)))];
    const userMap = new Map();
    if (userIds.length) {
      const users = await User.find({ _id: { $in: userIds } }).select('email fullName').lean();
      users.forEach((u) => userMap.set(String(u._id), u));
    }

    items = votes.map((v) => {
      const user = v.userId ? userMap.get(String(v.userId)) : null;
      const email = v.voterEmail || (user ? user.email : '') || 'Ẩn danh';
      const project = projectMap.get(String(v.projectId));
      return {
        voteId: String(v._id),
        email: String(email),
        projectCode: project ? project.code : '',
        projectTitle: project ? (project.title || project.name || '') : '',
        votedAt: v.createdAt,
        ipHash: v.ipHash || '',
        isValid: true,
      };
    });
  }

  return {
    items,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(totalRecords / limitNum) || 1,
      totalRecords,
    },
  };
};

module.exports = {
  castVote,
  getVoteSummary,
  listVotes,
  resolveVoterKey,
  resolveIpHash,
  hashVoterKey,
  listAdminVotingCampaigns,
  createVotingCampaign,
  updateVotingCampaign,
  updateVotingCampaignStatus,
  toggleProjectVoteLock,
  listPublicCampaigns,
  getPublicCampaignDetail,
  getVotedStatus,
  getPublicLeaderboard,
  getCampaignVoters,
};