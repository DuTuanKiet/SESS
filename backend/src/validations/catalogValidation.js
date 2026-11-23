const { z } = require('zod');

/**
 * Zod validation schemas cho Catalog (danh mục hệ thống).
 * Dùng Zod v4 chuẩn: `.trim().optional()` (không `.optional().trim()`).
 */

/** Slug URL -> typeParamSchema: map slug sang enum value */
const typeParamSchema = z
  .string({ required_error: 'Slug loại danh mục là bắt buộc' })
  .trim()
  .enum(['project-categories', 'evidence-types', 'faculties'], {
    message: 'Slug không hợp lệ. Chỉ chấp nhận: project-categories, evidence-types, faculties',
  });

/** Schema query cho danh sách catalog */
const listCatalogQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(100)),
    isActive: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true' ? true : v === 'false' ? false : undefined)),
    keyword: z.string().trim().optional(),
  })
  .passthrough();

/** Schema body tạo catalog mới */
const createCatalogBodySchema = z
  .object({
    type: z.enum(['PROJECT_CATEGORY', 'EVIDENCE_TYPE', 'FACULTY'], {
      message: 'Loại danh mục không hợp lệ. Chỉ chấp nhận: PROJECT_CATEGORY, EVIDENCE_TYPE, FACULTY',
    }),
    code: z.string({ required_error: 'Mã danh mục là bắt buộc' }).trim().min(1).max(50),
    name: z.string({ required_error: 'Tên danh mục là bắt buộc' }).trim().min(1).max(200),
    description: z.string().trim().optional().default(''),
    allowedExtensions: z.array(z.string().trim().min(1)).max(50).optional().default([]),
    maxSizeMb: z.number().int().min(0).optional().default(10),
    displayOrder: z.number().int().min(0).optional().default(0),
    isActive: z.boolean().optional().default(true),
    metadata: z.record(z.string(), z.any()).optional().default(null),
  })
  .strict();

/** Schema body cập nhật catalog */
const updateCatalogBodySchema = z
  .object({
    code: z.string().trim().min(1).max(50).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().optional(),
    allowedExtensions: z.array(z.string().trim().min(1)).max(50).optional(),
    maxSizeMb: z.number().int().min(0).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.string(), z.any()).optional(),
  })
  .strict();

module.exports = {
  typeParamSchema,
  listCatalogQuerySchema,
  createCatalogBodySchema,
  updateCatalogBodySchema,
};