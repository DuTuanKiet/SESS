const { z } = require('zod');

/**
 * Chuẩn hóa helper tạo metadata phân trang - tương thích 100% với mọi trang Frontend Admin.
 * Object `pagination` trả về luôn chứa đầy đủ cả 2 bộ khóa:
 *   { page, limit, total, totalPages, currentPage, totalRecords }
 */
function buildPagination({ page = 1, limit = 20, total = 0 }) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.max(1, Number(limit) || 20);
  const totalPages = Math.max(1, Math.ceil(total / l));
  return {
    page: p,
    limit: l,
    total,
    totalPages,
    currentPage: p,
    totalRecords: total,
  };
}

function paged({ page = 1, limit = 20, maxLimit = 100 } = {}) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(maxLimit, Math.max(1, Number(limit) || 20));
  return { page: p, limit: l, skip: (p - 1) * l };
}

/** Schema Zod dùng chung cho query phân trang + lọc trên các API danh sách Admin */
const adminListQuerySchema = z.object({
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  limit: z.string().optional().default('20').transform(Number).pipe(z.number().int().min(1).max(100)),
  keyword: z.string().trim().optional(),
  status: z.string().trim().optional(),
  role: z.string().trim().optional(),
  faculty: z.string().trim().optional(),
  className: z.string().trim().optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  sortBy: z.string().trim().optional(),
}).passthrough();

module.exports = { buildPagination, paged, adminListQuerySchema };