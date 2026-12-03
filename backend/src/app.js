const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('crypto');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { isLegacyPublicLogo } = require('./services/sponsorService');
const { notFoundHandler, errorHandler: apiErrorHandler } = require('./middlewares/errorMiddleware');
const { apiLimiter } = require('./middlewares/rateLimitMiddleware');
const { errorHandler: legacyErrorHandler } = require('./middlewares/errorHandler');

const app = express();
app.set('trust proxy', env.trustProxy);
app.use(require('./utils/requestContext').requestContextMiddleware);

// Helmet với cross-origin cho ảnh static: Frontend (localhost:5173) tải được ảnh từ Backend
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'no-referrer' },
  })
);

// Phục vụ ảnh statically từ /uploads (tự tạo uploads/competitions nếu chưa tồn tại)
const UPLOADS_DIR = env.uploadsDir;
const UPLOADS_COMPETITIONS_DIR = path.join(UPLOADS_DIR, 'competitions');
fs.mkdirSync(UPLOADS_COMPETITIONS_DIR, { recursive: true });
app.use('/uploads', async (req, res, next) => {
  let decoded;
  try {
    decoded = decodeURIComponent(req.path);
  } catch {
    return res.sendStatus(400);
  }
  if (/[\\:\0]/.test(decoded)) return res.sendStatus(404);
  const segments = path.posix.normalize(decoded).split('/').filter(Boolean);
  if (segments.some((segment) => /[. ]$/.test(segment))) return res.sendStatus(404);
  const folder = segments[0]?.toLowerCase();
  if (folder !== 'sponsors') return next();
  const filename = segments[1];
  if (segments.length !== 2 || !(await isLegacyPublicLogo(filename))) {
    return res.sendStatus(404);
  }
  return next();
}, express.static(UPLOADS_DIR));

// Per-request context (BR01/BR05): stable requestId for tracing/audit across concurrent requests.
app.use((req, res, next) => {
  req.requestId = req.get('x-request-id') || randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});

// Middlewares cơ bản
const corsOptions = {
  credentials: true,
  exposedHeaders: ['Content-Disposition'],
};
if (env.corsOrigin && env.corsOrigin !== '*') {
  corsOptions.origin = env.corsOrigin.split(',');
} else if (env.corsOrigin === '*') {
  corsOptions.origin = true;
} else {
  // Production without CORS_ORIGIN set - disable CORS
  corsOptions.origin = false;
}
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

// Route kiểm tra sức khỏe server (Health Check)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SESS Backend API is running smoothly!',
    data: { apiVersion: 'v1', basePath: '/api/v1' },
  });
});

// Toàn bộ API phiên bản 1: /api/v1/... (rate-limit tổng quát chống spam/scan)
// routes/index.js đã mount đủ route của cả 2 nhánh:
//   FR01-FR04 -> /auth, /users, /admin, /projects (FR03/FR04)
//   FR05-FR08 -> /mentors, /mentor-assignments, /evaluation-rubrics, /projects (admin duyệt + milestone)
app.use('/api/v1', apiLimiter, apiRoutes);

// 404 cho route không tồn tại -> đẩy sang Error Middleware
app.use(notFoundHandler);

/**
 * Error Middleware hợp nhất 2 nhánh:
 * - Lỗi nghiệp vụ của FR05-FR08 được tạo bằng createError (có statusCode nhưng KHÔNG phải ApiError)
 *   -> dùng handler gốc của FR05-FR08 để giữ nguyên error code riêng
 *      (PROJECT_NOT_FOUND, MENTOR_CAPACITY_EXCEEDED, MILESTONE_NOT_EDITABLE...).
 * - Các lỗi còn lại (ApiError, Mongoose ValidationError/CastError, JWT, JSON body...)
 *   -> dùng handler của FR01-FR04 để trả format thống nhất { success, message, code, errors? }.
 */
app.use((error, req, res, next) => {
  const isLegacyBusinessError =
    Boolean(error?.statusCode) && error.name !== 'ApiError' && !error.isOperational;

  return isLegacyBusinessError
    ? legacyErrorHandler(error, req, res, next)
    : apiErrorHandler(error, req, res, next);
});

module.exports = app;
