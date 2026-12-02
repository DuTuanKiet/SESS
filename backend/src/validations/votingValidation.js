const { z } = require('zod');
const { flexibleDateRequired, flexibleDateOptional } = require('../utils/zodHelpers');

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId (24 ký tự hex).' });

const voteProjectParamsSchema = z.object({ projectId: objectIdSchema });
const objectIdParamsSchema = z.object({ id: objectIdSchema });

const castVoteBodySchema = z.object({
  projectId: objectIdSchema,
  option: z.string().trim().min(1, 'Lựa chọn bình chọn là bắt buộc.').max(100),
  comment: z.string().trim().max(1000).optional(),
  recaptchaToken: z.string().optional(),
}).strict();

const VOTING_CAMPAIGN_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED'];
const VOTE_TYPES = ['VIDEO', 'POSTER', 'PROJECT'];

const listVotingCampaignsQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
    keyword: z.string().trim().optional(),
    status: z.string().trim().optional(),
    voteType: z.string().trim().optional(),
    competitionId: objectIdSchema.optional(),
    isPublic: z.union([z.boolean(), z.string()]).optional(),
    sortBy: z.string().trim().optional(),
  })
  .passthrough();

const createVotingCampaignBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Tiêu đề là bắt buộc').max(255),
    slug: z.string().trim().max(200).optional().default(''),
    description: z.string().trim().max(4000).optional().default(''),
    competitionId: objectIdSchema.optional().nullable(),
    projectIds: z.array(objectIdSchema).max(500).optional().default([]),
    voteType: z.enum(VOTE_TYPES).optional().default('PROJECT'),
    status: z.enum(VOTING_CAMPAIGN_STATUSES).optional().default('DRAFT'),
    startAt: flexibleDateRequired({ endOfDay: false }),
    endAt: flexibleDateRequired({ endOfDay: true }),
    maxVotesPerVoter: z.number().int().min(1).optional().default(1),
    showRealtimeResults: z.boolean().optional().default(true),
    isPublic: z.boolean().optional().default(true),
  })
  .passthrough();

const updateVotingCampaignBodySchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    slug: z.string().trim().max(200).optional(),
    description: z.string().trim().max(4000).optional(),
    competitionId: objectIdSchema.optional().nullable(),
    projectIds: z.array(objectIdSchema).max(500).optional(),
    voteType: z.enum(VOTE_TYPES).optional(),
    startAt: flexibleDateOptional({ endOfDay: false }),
    endAt: flexibleDateOptional({ endOfDay: true }),
    maxVotesPerVoter: z.number().int().min(1).optional(),
    showRealtimeResults: z.boolean().optional(),
    isPublic: z.boolean().optional(),
  })
  .passthrough();

const updateVotingCampaignStatusBodySchema = z
  .object({
    status: z.enum(VOTING_CAMPAIGN_STATUSES),
    reason: z.string().trim().optional().default(''),
  })
  .passthrough();

const publicCampaignListQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
    voteType: z.string().trim().optional(),
    status: z.string().trim().optional(),
  })
  .passthrough();

const publicLeaderboardQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
    sortBy: z.string().trim().optional(),
  })
  .passthrough();

const votedStatusQuerySchema = z.object({
  campaignId: objectIdSchema,
  voterKey: z.string().trim().min(1).optional(),
});

const campaignVotersQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('50').transform(Number).pipe(z.number().int().min(1).max(200)),
  keyword: z.string().trim().optional(),
}).passthrough();

module.exports = {
  voteProjectParamsSchema,
  objectIdParamsSchema,
  castVoteBodySchema,
  listVotingCampaignsQuerySchema,
  createVotingCampaignBodySchema,
  updateVotingCampaignBodySchema,
  updateVotingCampaignStatusBodySchema,
  publicCampaignListQuerySchema,
  publicLeaderboardQuerySchema,
  votedStatusQuerySchema,
  campaignVotersQuerySchema,
  VOTING_CAMPAIGN_STATUSES,
  VOTE_TYPES,
};