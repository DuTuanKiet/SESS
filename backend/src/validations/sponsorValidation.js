const { z } = require('zod');

const createSponsorSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    shortName: z.string().optional(),
    logoUrl: z.string().optional(),
    taxCode: z.string().regex(/^\d{10}(-\d{3})?$/).optional().or(z.literal('')),
    type: z.enum(['ENTERPRISE', 'INVESTMENT_FUND', 'ALUMNI', 'SOCIAL_ORG', 'INTERNAL_UNIT', 'INDIVIDUAL']).optional(),
    industry: z.string().optional(),
    address: z.string().optional(),
    website: z.string().optional(),
    partnershipStatus: z.enum(['ACTIVE', 'INACTIVE', 'PENDING', 'TERMINATED']).optional(),
  }).passthrough(),
});

const createSponsorCompetitionSchema = z.object({
  body: z.object({
    sponsorId: z.string(),
    competitionId: z.string(),
    year: z.number().int(),
    tier: z.enum(['DIAMOND', 'GOLD', 'SILVER', 'BRONZE', 'MEDIA', 'IN_KIND', 'SCHOLARSHIP']).optional(),
    committedCash: z.number().min(0).optional(),
    receivedCash: z.number().min(0).optional(),
    inKindDescription: z.string().optional(),
    inKindValue: z.number().min(0).optional(),
    inKindReceived: z.boolean().optional(),
    contractNumber: z.string().optional(),
    contractDate: z.string().optional(),
  }).passthrough(),
});

module.exports = { createSponsorSchema, createSponsorCompetitionSchema };
