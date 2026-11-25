const { z } = require('zod');

/** Schema query cho GET /admin/competitions */
const listCompetitionsQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(100)),
    keyword: z.string().trim().optional(),
    status: z.string().trim().optional(),
    season: z.string().trim().optional(),
    sortBy: z.string().trim().optional(),
  })
  .passthrough();

/** Schema params :id */
const competitionIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID cuoc thi khong hop le'),
});

/** Schema params round/award: competitionId + roundId/awardId */
const competitionRoundParamsSchema = z.object({
  competitionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID cuoc thi khong hop le'),
  roundId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID vong thi khong hop le'),
});

const competitionAwardParamsSchema = z.object({
  competitionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID cuoc thi khong hop le'),
  awardId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID giai thuong khong hop le'),
});

const roundDateFields = (data) => {
  const toDate = (v) => (v ? new Date(v) : null);
  const subOpen = toDate(data.submissionOpenAt);
  const subClose = toDate(data.submissionCloseAt);
  const scoreClose = toDate(data.scoringCloseAt);
  const valid = (d) => d && !Number.isNaN(d.getTime());
  if (valid(subOpen) && valid(subClose) && !(subOpen < subClose)) return false;
  if (valid(subClose) && valid(scoreClose) && !(subClose < scoreClose)) return false;
  return true;
};

/** Schema body POST vong thi cap cuoc thi */
const competitionRoundBodySchema = z
  .object({
    roundNumber: z.coerce.number().int().min(1, 'So thu tu vong phai la so nguyen duong'),
    roundName: z.string().trim().min(1, 'Ten vong thi bat buoc').max(200),
    stageType: z.enum(['PRELIM', 'SEMI', 'FINAL', 'OTHER']).optional().default('OTHER'),
    status: z.enum(['OPEN', 'UPCOMING', 'CLOSED']).optional().default('UPCOMING'),
    submissionOpenAt: z.string().datetime().optional().nullable(),
    submissionCloseAt: z.string().datetime().optional().nullable(),
    scoringOpenAt: z.string().datetime().optional().nullable(),
    scoringCloseAt: z.string().datetime().optional().nullable(),
    rubricName: z.string().trim().max(200).optional().default(''),
    requiredDocs: z.string().trim().optional().default(''),
    description: z.string().trim().optional().default(''),
  })
  .refine(roundDateFields, {
    message: 'Thoi gian khong hop le: submissionOpenAt < submissionCloseAt < scoringCloseAt',
    path: ['submissionOpenAt'],
  });

/** Schema body PUT vong thi cap cuoc thi (cac truong tuych chon) */
const competitionRoundUpdateBodySchema = z
  .object({
    roundNumber: z.coerce.number().int().min(1).optional(),
    roundName: z.string().trim().min(1).max(200).optional(),
    stageType: z.enum(['PRELIM', 'SEMI', 'FINAL', 'OTHER']).optional(),
    status: z.enum(['OPEN', 'UPCOMING', 'CLOSED']).optional(),
    submissionOpenAt: z.string().datetime().optional().nullable(),
    submissionCloseAt: z.string().datetime().optional().nullable(),
    scoringOpenAt: z.string().datetime().optional().nullable(),
    scoringCloseAt: z.string().datetime().optional().nullable(),
    rubricName: z.string().trim().max(200).optional(),
    requiredDocs: z.string().trim().optional(),
    description: z.string().trim().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Khong co du lieu cap nhat' })
  .refine(roundDateFields, {
    message: 'Thoi gian khong hop le: submissionOpenAt < submissionCloseAt < scoringCloseAt',
    path: ['submissionOpenAt'],
  });

/** Schema body POST/PUT giai thuong cap cuoc thi */
const competitionAwardBodySchema = z.object({
  rank: z.string().trim().min(1, 'Hang giai bat buoc').max(100),
  quantity: z.coerce.number().int().min(1).optional().default(1),
  cashAmount: z.string().trim().optional().default(''),
  perk: z.string().trim().optional().default(''),
});

/** Schema body POST /admin/competitions */
const createCompetitionBodySchema = z
  .object({
    code: z.string().trim().min(1, 'Mã cuộc thi là bắt buộc').max(50),
    name: z.string().trim().min(1, 'Tên cuộc thi là bắt buộc').max(255),
    slug: z.string().trim().max(200).optional().default(''),
    season: z.string().trim().max(50).optional().default(''),
    description: z.string().trim().max(4000).optional().default(''),
    rules: z.string().trim().max(10000).optional().default(''),
    categories: z.array(z.string().trim().min(1)).max(50).optional().default([]),
    prizes: z
      .array(
        z.object({
          rank: z.string().trim().optional().default(''),
          name: z.string().trim().optional().default(''),
          cashAmount: z.number().min(0).optional().default(0),
          description: z.string().trim().optional().default(''),
        }),
      )
      .optional()
      .default([]),
    status: z
      .enum(['DRAFT', 'UPCOMING', 'OPEN', 'JUDGING', 'COMPLETED', 'ARCHIVED'])
      .optional()
      .default('DRAFT'),
    registrationOpenAt: z.string().trim().datetime().optional().default(null),
    registrationCloseAt: z.string().trim().datetime().optional().default(null),
    votingOpenAt: z.string().trim().datetime().optional().default(null),
    votingCloseAt: z.string().trim().datetime().optional().default(null),
    resultAnnouncedAt: z.string().trim().datetime().optional().default(null),
    isPublic: z.boolean().optional().default(true),
    bannerUrl: z.string().trim().max(2048).optional().refine(v => v === '' || v.startsWith('/uploads/') || /^https?:\/\//.test(v), 'URL anh khong hop le').default(''),
  })
  .passthrough();

/** Schema body PUT /admin/competitions/:id */
const updateCompetitionBodySchema = z
  .object({
    code: z.string().trim().min(1).max(50).optional(),
    name: z.string().trim().min(1).max(255).optional(),
    slug: z.string().trim().max(200).optional().default(''),
    season: z.string().trim().max(50).optional().default(''),
    description: z.string().trim().max(4000).optional().default(''),
    rules: z.string().trim().max(10000).optional().default(''),
    categories: z.array(z.string().trim().min(1)).max(50).optional(),
    prizes: z
      .array(
        z.object({
          rank: z.string().trim().optional().default(''),
          name: z.string().trim().optional().default(''),
          cashAmount: z.number().min(0).optional().default(0),
          description: z.string().trim().optional().default(''),
        }),
      )
      .optional(),
    registrationOpenAt: z.string().trim().datetime().optional().default(null),
    registrationCloseAt: z.string().trim().datetime().optional().default(null),
    votingOpenAt: z.string().trim().datetime().optional().default(null),
    votingCloseAt: z.string().trim().datetime().optional().default(null),
    resultAnnouncedAt: z.string().trim().datetime().optional().default(null),
    isPublic: z.boolean().optional(),
    bannerUrl: z.string().trim().max(2048).optional().refine(v => v === '' || v.startsWith('/uploads/') || /^https?:\/\//.test(v), 'URL anh khong hop le').default(''),
  })
  .passthrough();

/** Schema body PATCH /admin/competitions/:id/status */
const updateCompetitionStatusBodySchema = z
  .object({
    status: z.enum(['DRAFT', 'UPCOMING', 'OPEN', 'JUDGING', 'COMPLETED', 'ARCHIVED']),
    reason: z.string().trim().optional().default(''),
  })
  .passthrough();

module.exports = {
  listCompetitionsQuerySchema,
  competitionIdParamsSchema,
  competitionRoundParamsSchema,
  competitionAwardParamsSchema,
  competitionRoundBodySchema,
  competitionRoundUpdateBodySchema,
  competitionAwardBodySchema,
  createCompetitionBodySchema,
  updateCompetitionBodySchema,
  updateCompetitionStatusBodySchema,
};
