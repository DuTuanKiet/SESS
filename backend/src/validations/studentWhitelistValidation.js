const { z } = require('zod');

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId (24 ký tự hex).' });

const studentWhitelistIdParamsSchema = z.object({ id: objectIdSchema });

const getStudentWhitelistQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).refine((v) => v >= 1, 'page >= 1.'),
  limit: z.string().optional().default('20').transform(Number).refine((v) => v >= 1 && v <= 100, 'limit 1-100.'),
  keyword: z.string().optional().trim(),
  email: z.string().trim().optional(),
  studentId: z.string().trim().optional(),
  fullName: z.string().trim().optional(),
  faculty: z.string().trim().optional(),
  className: z.string().trim().optional(),
  isActivated: z.enum(['true', 'false']).optional().transform((v) => v === 'true'),
}).strict();

const createStudentWhitelistBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  studentId: z.string().trim().min(1, 'Mã số sinh viên là bắt buộc.').max(50),
  fullName: z.string().trim().min(1, 'Họ tên là bắt buộc.').max(100),
  className: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
  phone: z.string().trim().optional().default(''),
  advisorEmail: z.string().trim().toLowerCase().optional().default(''),
}).strict();

const updateStudentWhitelistBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.').optional(),
  studentId: z.string().trim().min(1).max(50).optional(),
  fullName: z.string().trim().min(1).max(100).optional(),
  className: z.string().trim().optional().default(''),
  faculty: z.string().trim().optional().default(''),
  phone: z.string().trim().optional().default(''),
  advisorEmail: z.string().trim().toLowerCase().optional().default(''),
}).strict();

module.exports = {
  studentWhitelistIdParamsSchema,
  getStudentWhitelistQuerySchema,
  createStudentWhitelistBodySchema,
  updateStudentWhitelistBodySchema,
};
