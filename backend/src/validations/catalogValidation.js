const { z } = require('zod');
const { optionalEmailOrEmpty } = require('../utils/zodHelpers');

/**
 * Zod validation schemas cho Catalog (danh mục hệ thống).
 * Dùng Zod v4 chuẩn: `.trim().optional()` (không `.optional().trim()`).
 */

/** Slug URL -> typeParamSchema: map slug sang enum value */
const typeParamSchema = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim() : v),
  z.enum(['project-categories', 'evidence-types', 'faculties'], {
    message: 'Slug không hợp lệ. Chỉ chấp nhận: project-categories, evidence-types, faculties',
  }),
);

/** Schema query cho danh sách catalog */
const listCatalogQuerySchema = z
  .object({
    page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
    limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
    isActive: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true' ? true : v === 'false' ? false : undefined)),
    keyword: z.string().trim().optional(),
  })
  .passthrough();

/** Map slug -> type enum */
const slugToType = {
  'project-categories': 'PROJECT_CATEGORY',
  'evidence-types': 'EVIDENCE_TYPE',
  'faculties': 'FACULTY',
};

/** Schema body tạo catalog mới - type optional (lấy từ req.params.type) */
const createCatalogBodySchema = z
  .object({
    type: z.enum(['PROJECT_CATEGORY', 'EVIDENCE_TYPE', 'FACULTY'], {
      message: 'Loại danh mục không hợp lệ. Chỉ chấp nhận: PROJECT_CATEGORY, EVIDENCE_TYPE, FACULTY',
    }).optional(),
    code: z.string({ required_error: 'Mã danh mục là bắt buộc' }).trim().min(1).max(50),
    name: z.string({ required_error: 'Tên danh mục là bắt buộc' }).trim().min(1).max(200),
    description: z.string().trim().optional(),
    allowedExtensions: z.array(z.string().trim().min(1)).max(50).optional().default([]),
    maxSizeMb: z.number().int().min(0).optional().default(10),
    displayOrder: z.number().int().min(0).optional().default(0),
    isActive: z.boolean().optional().default(true),
    metadata: z.record(z.string(), z.any()).optional(),
    // Các field bổ sung từ useAdminCatalogsStore.js
    competitionIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional().default([]),
    isGlobal: z.boolean().optional().default(false),
    contactEmail: optionalEmailOrEmpty(),
    scope: z.string().trim().optional(),
    requiredLabel: z.string().trim().optional(),
    formats: z.array(z.string().trim().min(1)).max(50).optional().default([]),
    evidenceConfig: z.object({
      required: z.boolean().optional(),
      maxFiles: z.number().int().min(1).optional(),
      allowedTypes: z.array(z.string()).optional(),
      maxSizeMb: z.number().int().min(1).optional(),
    }).optional(),
    facultyConfig: z.object({
      code: z.string().trim().optional(),
      contactEmail: optionalEmailOrEmpty(),
    }).optional(),
  })
  .strict()
  .refine((_data) => {
    // type có thể lấy từ params, nhưng nếu có trong body thì phải hợp lệ
    return true;
  });

/** Schema body cập nhật catalog */
const updateCatalogBodySchema = z
  .object({
    type: z.enum(['PROJECT_CATEGORY', 'EVIDENCE_TYPE', 'FACULTY'], {
      message: 'Loại danh mục không hợp lệ. Chỉ chấp nhận: PROJECT_CATEGORY, EVIDENCE_TYPE, FACULTY',
    }).optional(),
    code: z.string().trim().min(1).max(50).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().optional(),
    allowedExtensions: z.array(z.string().trim().min(1)).max(50).optional(),
    maxSizeMb: z.number().int().min(0).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.string(), z.any()).optional(),
    // Các field bổ sung từ useAdminCatalogsStore.js
    competitionIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
    isGlobal: z.boolean().optional(),
    contactEmail: optionalEmailOrEmpty(),
    scope: z.string().trim().optional(),
    requiredLabel: z.string().trim().optional(),
    formats: z.array(z.string().trim().min(1)).max(50).optional(),
    evidenceConfig: z.object({
      required: z.boolean().optional(),
      maxFiles: z.number().int().min(1).optional(),
      allowedTypes: z.array(z.string()).optional(),
      maxSizeMb: z.number().int().min(1).optional(),
    }).optional(),
    facultyConfig: z.object({
      code: z.string().trim().optional(),
      contactEmail: optionalEmailOrEmpty(),
    }).optional(),
  })
  .strict();

module.exports = {
  typeParamSchema,
  listCatalogQuerySchema,
  createCatalogBodySchema,
  updateCatalogBodySchema,
  slugToType,
};
