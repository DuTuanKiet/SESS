const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID không hợp lệ');

/** Query chung cho các API danh sách Admin (phân trang + lọc + sắp xếp) */
const adminListQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
  keyword: z.string().trim().optional(),
  status: z.string().trim().optional(),
  role: z.string().trim().optional(),
  faculty: z.string().trim().optional(),
  className: z.string().trim().optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

/** GET /admin/users */
const listUsersQuerySchema = adminListQuerySchema.extend({
  search: z.string().trim().optional(),
});

/** GET /admin/projects */
const listProjectsQuerySchema = adminListQuerySchema.extend({
  needsAdminReview: z.union([z.boolean(), z.string()]).optional(),
  search: z.string().trim().optional(),
});

/** GET /admin/audit-logs */
const listAuditLogsQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
  action: z.string().trim().optional(),
  targetEntity: z.string().trim().optional(),
  actorId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'actorId không hợp lệ').optional(),
  targetId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'targetId không hợp lệ').optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  severity: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

/** GET /admin/member-change-requests */
const listMemberChangeRequestsQuerySchema = adminListQuerySchema.extend({
  type: z.string().trim().optional(),
});

/** GET /admin/email-logs */
const listEmailLogsQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
  status: z.string().trim().optional(),
  recipient: z.string().trim().optional(),
  projectId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'projectId không hợp lệ').optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

/** GET /admin/mentors */
const listMentorsQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
  keyword: z.string().trim().optional(),
  status: z.string().trim().optional(),
  faculty: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

/** GET /admin/contact-messages */
const listContactMessagesQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(500)),
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

/** GET /admin/audit-logs/export */
const exportAuditLogsQuerySchema = z.object({
  action: z.string().trim().optional(),
  targetEntity: z.string().trim().optional(),
  actorId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'actorId không hợp lệ').optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  severity: z.string().trim().optional(),
}).passthrough();

/** Schema params chung dùng cho các route admin có :id (không cụ thể entity) */
const objectIdParamsSchema = z.object({ id: objectIdSchema });

/** Schema params cho evaluationId */
const evaluationIdParamsSchema = z.object({ evaluationId: objectIdSchema });

module.exports = {
  objectIdSchema,
  objectIdParamsSchema,
  evaluationIdParamsSchema,
  adminListQuerySchema,
  listUsersQuerySchema,
  listProjectsQuerySchema,
  listAuditLogsQuerySchema,
  listMemberChangeRequestsQuerySchema,
  listEmailLogsQuerySchema,
  listMentorsQuerySchema,
  listContactMessagesQuerySchema,
  exportAuditLogsQuerySchema,
};