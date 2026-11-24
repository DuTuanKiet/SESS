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
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID cuộc thi không hợp lệ'),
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
  createCompetitionBodySchema,
  updateCompetitionBodySchema,
  updateCompetitionStatusBodySchema,
};
