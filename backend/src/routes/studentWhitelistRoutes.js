const express = require('express');
const multer = require('multer');
const studentWhitelistController = require('../controllers/studentWhitelistController');
const { authenticate, checkRole } = require('../middlewares/authMiddleware');
const { requireRecaptcha } = require('../middlewares/recaptchaMiddleware');
const { createPublicEndpointLimiter } = require('../middlewares/redisRateLimitMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { USER_ROLES } = require('../utils/constants');
const {
  studentWhitelistIdParamsSchema,
  getStudentWhitelistQuerySchema,
  createStudentWhitelistBodySchema,
  updateStudentWhitelistBodySchema,
} = require('../validations/studentWhitelistValidation');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/csv',
      'text/csv',
    ];
    const allowedExts = ['.xls', '.xlsx', '.csv'];
    const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    const mimeOk = allowedMimes.includes(file.mimetype);
    const extOk = allowedExts.includes(ext);
    if (mimeOk || extOk) cb(null, true);
    else cb(new Error('Chỉ chấp nhận file Excel (.xls, .xlsx) hoặc CSV (.csv)'));
  },
});

router.use(authenticate, checkRole(USER_ROLES.ADMIN));

const whitelistImportLimiter = createPublicEndpointLimiter({
  max: 5,
  windowSeconds: 300,
  scope: 'whitelist-import',
  message: 'Bạn đã import danh sách quá nhiều lần. Vui lòng thử lại sau.',
  code: 'WHITELIST_IMPORT_RATE_LIMIT_EXCEEDED',
});

router.get(
  '/',
  validate({ query: getStudentWhitelistQuerySchema }),
  studentWhitelistController.getStudentWhitelist,
);
router.post(
  '/',
  validate({ body: createStudentWhitelistBodySchema }),
  studentWhitelistController.createStudentWhitelist,
);
router.patch(
  '/:id',
  validate({ params: studentWhitelistIdParamsSchema, body: updateStudentWhitelistBodySchema }),
  studentWhitelistController.updateStudentWhitelist,
);
router.delete(
  '/:id',
  validate({ params: studentWhitelistIdParamsSchema }),
  studentWhitelistController.removeStudentWhitelist,
);
router.get(
  '/import-template',
  studentWhitelistController.downloadStudentWhitelistImportTemplate,
);
router.post(
  '/import/preview',
  studentWhitelistController.previewStudentWhitelistImport,
);
router.post(
  '/import',
  whitelistImportLimiter,
  upload.single('file'),
  requireRecaptcha({ expectedAction: 'whitelist_import' }),
  studentWhitelistController.importStudentWhitelistExcel,
);

module.exports = router;
