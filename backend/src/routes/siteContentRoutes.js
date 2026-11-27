const express = require('express');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const { createPublicEndpointLimiter } = require('../middlewares/redisRateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  getPublicSiteContent,
  getAllAdminSiteContent,
  updateSiteContent,
  resetSiteContent,
} = require('../controllers/siteContentController');
const {
  updateSiteContentBodySchema,
  siteContentKeyParamsSchema,
  siteContentQuerySchema,
} = require('../validations/siteContentValidation');

const router = express.Router();

// Rate limit nhẹ cho public endpoint: 400 request / 15 phút, đủ thoáng cho chuyển trang liên tục
const publicContentLimiter = createPublicEndpointLimiter({
  max: 400,
  windowSeconds: 15 * 60,
  scope: 'public-site-content',
  message: 'Bạn đã yêu cầu nội dung quá nhiều lần. Vui lòng thử lại sau.',
  code: 'CONTENT_RATE_LIMIT_EXCEEDED',
});

// ==================== PUBLIC API ====================
// GET /api/v1/public/site-content/:key
router.get(
  '/site-content/:key',
  publicContentLimiter,
  validate({ params: siteContentKeyParamsSchema, query: siteContentQuerySchema }),
  getPublicSiteContent,
);

// ==================== ADMIN API (auth + ADMIN role) ====================
router.use(authenticate, checkRole(USER_ROLES.ADMIN));

// GET /api/v1/admin/site-content - lấy toàn bộ 5 mục
router.get('/site-content', getAllAdminSiteContent);

// PUT /api/v1/admin/site-content/:key - cập nhật
router.put(
  '/site-content/:key',
  validate({ params: siteContentKeyParamsSchema, body: updateSiteContentBodySchema }),
  updateSiteContent,
);

// POST /api/v1/admin/site-content/:key/reset - khôi phục mặc định
router.post(
  '/site-content/:key/reset',
  validate({ params: siteContentKeyParamsSchema }),
  resetSiteContent,
);

module.exports = router;