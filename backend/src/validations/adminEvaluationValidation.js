const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID không hợp lệ');

const assignJudgeBodySchema = z.object({
  evaluationRoundId: objectIdSchema,
  projectId: objectIdSchema,
  evaluatorId: objectIdSchema,
  rubricVersionId: objectIdSchema.optional(),
});

const bulkAssignBodySchema = z.object({
  evaluationRoundId: objectIdSchema,
  projectIds: z.array(objectIdSchema).min(1, 'Thiếu danh sách projectIds.'),
  judgeIds: z.array(objectIdSchema).optional().default([]),
  rubricVersionId: objectIdSchema.optional(),
  councilId: objectIdSchema.optional(),
}).refine((data) => (data.judgeIds?.length > 0) || Boolean(data.councilId), {
  message: 'Phải cung cấp ít nhất một judgeIds hoặc councilId.',
  path: ['judgeIds'],
});

const evaluationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(500).optional().default(20),
  evaluationRoundId: objectIdSchema.optional(),
  projectId: objectIdSchema.optional(),
  evaluatorId: objectIdSchema.optional(),
  status: z.string().trim().optional(),
  hasDeviation: z.string().optional(),
}).passthrough();

const roundParamsSchema = z.object({
  evaluationRoundId: objectIdSchema,
});

const migrateLegacyEvaluationsBodySchema = z.object({
  dryRun: z.boolean().optional().default(true),
  limit: z.number().int().min(0).max(5000).optional().default(0),
});

const roundDateFields = (data) => {
  const subOpen = data.submissionOpenAt ? new Date(data.submissionOpenAt) : null;
  const subClose = data.submissionCloseAt ? new Date(data.submissionCloseAt) : null;
  const scoreClose = data.scoringCloseAt ? new Date(data.scoringCloseAt) : null;
  const valid = (d) => d && !Number.isNaN(d.getTime());
  if (valid(subOpen) && valid(subClose) && !(subOpen < subClose)) return false;
  if (valid(subClose) && valid(scoreClose) && !(subClose < scoreClose)) return false;
  return true;
};

const createRoundBodySchema = z.object({
  roundNumber: z.number().int().min(1),
  roundName: z.string().min(1),
  rubricId: objectIdSchema,
  status: z.enum(['OPEN','CLOSED']).optional(),
  stageType: z.enum(['PRELIM','SEMI','FINAL','OTHER']).optional(),
  description: z.string().optional(),
  submissionOpenAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  submissionCloseAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  scoringOpenAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  scoringCloseAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  isActive: z.boolean().optional(),
  isPublished: z.boolean().optional(),
}).refine(roundDateFields, {
  message: 'Thoi gian khong hop le: submissionOpenAt < submissionCloseAt < scoringCloseAt',
  path: ['submissionOpenAt'],
});

const updateRoundBodySchema = z.object({
  roundNumber: z.number().int().min(1).optional(),
  roundName: z.string().min(1).optional(),
  rubricId: objectIdSchema.optional(),
  status: z.enum(['OPEN','CLOSED']).optional(),
  stageType: z.enum(['PRELIM','SEMI','FINAL','OTHER']).optional(),
  description: z.string().optional(),
  submissionOpenAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  submissionCloseAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  scoringOpenAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  scoringCloseAt: z.string().datetime().nullable().optional().or(z.string().optional()),
  isActive: z.boolean().optional(),
  isPublished: z.boolean().optional(),
}).refine((v)=>Object.keys(v).length>0,{message:'Khong co du lieu cap nhat'})
  .refine(roundDateFields, {
    message: 'Thoi gian khong hop le: submissionOpenAt < submissionCloseAt < scoringCloseAt',
    path: ['submissionOpenAt'],
  });

module.exports = {
  assignJudgeBodySchema,
  bulkAssignBodySchema,
  evaluationsQuerySchema,
  roundParamsSchema,
  migrateLegacyEvaluationsBodySchema,
  createRoundBodySchema,
  updateRoundBodySchema,
};