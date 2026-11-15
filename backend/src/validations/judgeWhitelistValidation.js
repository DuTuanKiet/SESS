const { z } = require('zod');

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId (24 ký tự hex).' });

const judgeWhitelistIdParamsSchema = z.object({ id: objectIdSchema });

const getJudgeWhitelistQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).refine((v) => v >= 1, 'page >= 1.'),
  limit: z.string().optional().default('20').transform(Number).refine((v) => v >= 1 && v <= 100, 'limit 1-100.'),
  keyword: z.string().optional(),
  faculty: z.string().optional(),
}).passthrough();

const createJudgeWhitelistBodySchema = z.object({
  fullName: z.string().trim().min(1, 'Họ tên giám khảo là bắt buộc.').max(100),
  staffCode: z.string().trim().min(1, 'Mã số cán bộ là bắt buộc.').toUpperCase().max(50),
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  phone: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
}).strict();

const updateJudgeWhitelistBodySchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  staffCode: z.string().trim().min(1).toUpperCase().max(50).optional(),
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.').optional(),
  phone: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
}).strict();

module.exports = {
  judgeWhitelistIdParamsSchema,
  getJudgeWhitelistQuerySchema,
  createJudgeWhitelistBodySchema,
  updateJudgeWhitelistBodySchema,
};
