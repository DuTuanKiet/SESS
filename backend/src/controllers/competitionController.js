const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');
const Competition = require('../models/Competition');
const CatalogItem = require('../models/CatalogItem');
const competitionService = require('../services/competitionService');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ENTITIES } = require('../utils/constants');
const {
  buildReportWorkbook,
  sendWorkbook,
  localize,
  fmtDate,
  buildFilterSubtitle,
  buildExportFilename,
  COMPETITION_STATUS_LABELS,
} = require('../utils/excelFormatter');
const {
  humanizeEnum,
  COMPETITION_TYPE_LABELS,
  resolveFacultiesText,
} = require('../utils/excelHumanizer');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const UPLOADS_COMPETITIONS_DIR = path.join(UPLOADS_DIR, 'competitions');
fs.mkdirSync(UPLOADS_COMPETITIONS_DIR, { recursive: true });

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BANNER_SIZE = 5 * 1024 * 1024; // 5MB

const bannerUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_COMPETITIONS_DIR),
    filename: (_req, file, cb) => {
      const ext = (path.extname(file.originalname) || '.png').toLowerCase();
      cb(null, `banner-${Date.now()}-${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: MAX_BANNER_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new Error('Chỉ chấp nhận ảnh định dạng JPEG, PNG hoặc WEBP'));
    }
    cb(null, true);
  },
});

/**
 * POST /api/v1/admin/competitions/upload-banner
 * Tải ảnh bìa cuộc thi lên server, trả về URL tương đối /uploads/competitions/<filename>.
 * Bảo mật: authenticate + checkRole(ADMIN) + giới hạn 5MB + lọc MIME ảnh.
 */
const handleUploadBanner = async (req, res, next) => {
  try {
    if (!req.file) {
      throw ApiError.badRequest('Vui lòng chọn tệp ảnh bìa (JPEG/PNG/WEBP)', 'MISSING_BANNER_FILE');
    }
    const relativeUrl = `/uploads/competitions/${req.file.filename}`;
    await logAuditAction({
      actor: req.user,
      action: 'UPLOAD_COMPETITION_BANNER',
      targetEntity: AUDIT_ENTITIES.COMPETITIONS,
      targetId: relativeUrl,
      newValues: { filename: req.file.filename, originalName: req.file.originalname, size: req.file.size, url: relativeUrl },
    });
    res.status(200).json({
      success: true,
      message: 'Tải ảnh bìa cuộc thi thành công.',
      data: { url: relativeUrl },
    });
  } catch (e) {
    if (e instanceof multer.MulterError) {
      if (e.code === 'LIMIT_FILE_SIZE') {
        return next(ApiError.badRequest('Kích thước ảnh bìa tối đa 5MB', 'BANNER_FILE_TOO_LARGE'));
      }
      return next(ApiError.badRequest(e.message, 'BANNER_UPLOAD_ERROR'));
    }
    next(e);
  }
};

const competitionController = {
  /**
   * GET /api/v1/competitions
   */
  list: async (req, res, next) => {
    try {
      const data = await competitionService.list(req.query);
      res.status(200).json({ success: true, message: 'Lay danh sach cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * GET /api/v1/competitions/stats
   */
  stats: async (req, res, next) => {
    try {
      const data = await competitionService.getStats();
      res.status(200).json({ success: true, message: 'Lay thong ke cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * GET /api/v1/competitions/:id
   */
  getById: async (req, res, next) => {
    try {
      const data = await competitionService.getById(req.params.id);
      res.status(200).json({ success: true, message: 'Lay chi tiet cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions
   */
  handleListAdminCompetitions: async (req, res, next) => {
    try {
      const data = await competitionService.listAdmin(req.query);
      res.status(200).json({ success: true, message: 'Lay danh sach cuoc thi (admin) thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/:id
   */
  handleGetAdminCompetitionById: async (req, res, next) => {
    try {
      const data = await competitionService.getAdminById(req.params.id);
      res.status(200).json({ success: true, message: 'Lay chi tiet cuoc thi (admin) thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - POST /api/v1/admin/competitions
   */
  handleCreateCompetition: async (req, res, next) => {
    try {
      const data = await competitionService.createCompetition(req.body, req.user);
      res.status(201).json({ success: true, message: 'Tao cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PUT /api/v1/admin/competitions/:id
   */
  handleUpdateCompetition: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetition(req.params.id, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PATCH /api/v1/admin/competitions/:id/status
   */
  handleUpdateCompetitionStatus: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetitionStatus(req.params.id, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat trang thai cuoc thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/:id/rounds
   */
  handleListCompetitionRounds: async (req, res, next) => {
    try {
      const data = await competitionService.listCompetitionRounds(req.params.id);
      res.status(200).json({ success: true, message: 'Lay danh sach vong thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - POST /api/v1/admin/competitions/:id/rounds
   */
  handleCreateCompetitionRound: async (req, res, next) => {
    try {
      const data = await competitionService.createCompetitionRound(req.params.id, req.body, req.user);
      res.status(201).json({ success: true, message: 'Tao vong thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PUT /api/v1/admin/competitions/:id/rounds/:roundId
   */
  handleUpdateCompetitionRound: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetitionRound(req.params.id, req.params.roundId, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat vong thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - DELETE /api/v1/admin/competitions/:id/rounds/:roundId
   */
  handleDeleteCompetitionRound: async (req, res, next) => {
    try {
      const data = await competitionService.deleteCompetitionRound(req.params.id, req.params.roundId, req.user);
      res.status(200).json({ success: true, message: 'Xoa vong thi thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/:id/awards
   */
  handleListCompetitionAwards: async (req, res, next) => {
    try {
      const data = await competitionService.listCompetitionAwards(req.params.id);
      res.status(200).json({ success: true, message: 'Lay danh sach giai thuong thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - POST /api/v1/admin/competitions/:id/awards
   */
  handleCreateCompetitionAward: async (req, res, next) => {
    try {
      const data = await competitionService.createCompetitionAward(req.params.id, req.body, req.user);
      res.status(201).json({ success: true, message: 'Tao giai thuong thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - PUT /api/v1/admin/competitions/:id/awards/:awardId
   */
  handleUpdateCompetitionAward: async (req, res, next) => {
    try {
      const data = await competitionService.updateCompetitionAward(req.params.id, req.params.awardId, req.body, req.user);
      res.status(200).json({ success: true, message: 'Cap nhat giai thuong thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - DELETE /api/v1/admin/competitions/:id/awards/:awardId
   */
  handleDeleteCompetitionAward: async (req, res, next) => {
    try {
      const data = await competitionService.deleteCompetitionAward(req.params.id, req.params.awardId, req.user);
      res.status(200).json({ success: true, message: 'Xoa giai thuong thanh cong.', data });
    } catch (e) {
      next(e);
    }
  },

  /**
   * ADMIN - GET /api/v1/admin/competitions/export-excel
   * Xuất danh sách cuộc thi ra file Excel chuẩn CTUT
   */
  handleExportCompetitionsExcel: async (req, res, next) => {
    try {
      const { status, keyword, faculty } = req.query;
      const q = {};
      if (status && status !== 'ALL') q.status = status;
      if (keyword) q.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { code: { $regex: keyword, $options: 'i' } },
      ];
      if (faculty && faculty !== 'ALL') q.faculties = faculty;

      const competitions = await Competition.find(q).sort({ createdAt: -1 }).lean();

      let facultyMap = {};
      try {
        const facultyItems = await CatalogItem.find({ type: 'FACULTY' }).select('code name').lean();
        facultyMap = {};
        for (const f of facultyItems) {
          if (f.code) facultyMap[f.code] = f.name;
          if (f.name) facultyMap[f.name] = f.name;
        }
      } catch {
        facultyMap = {};
      }

      const columns = [
        { header: 'STT', key: 'stt', align: 'center', width: 8 },
        { header: 'Mã cuộc thi', key: 'code', align: 'center' },
        { header: 'Tên cuộc thi', key: 'name', align: 'left' },
        { header: 'Trạng thái', key: 'status', align: 'center', map: (v) => localize(v, COMPETITION_STATUS_LABELS) },
        { header: 'Loại hình', key: 'type', align: 'center', map: (v) => humanizeEnum(v, COMPETITION_TYPE_LABELS) },
        { header: 'Ngày bắt đầu', key: 'startDate', align: 'center' },
        { header: 'Ngày kết thúc', key: 'endDate', align: 'center' },
        { header: 'Khoa tham gia', key: 'faculties', align: 'left' },
        { header: 'Giải thưởng', key: 'awards', align: 'left' },
        { header: 'Ngày tạo', key: 'createdAt', align: 'center' },
      ];
      const rows = competitions.map((c, idx) => {
        const prizeSummary = Array.isArray(c.awards)
          ? c.awards.map((a) => `${a.rank || ''} ${a.prizeName || ''}`.trim()).join('; ')
          : '';
        return {
          stt: idx + 1,
          code: c.code || '',
          name: c.name || '',
          status: c.status || '',
          type: humanizeEnum(c.type, COMPETITION_TYPE_LABELS),
          startDate: fmtDate(c.startDate),
          endDate: fmtDate(c.endDate),
          faculties: resolveFacultiesText(c.faculties, facultyMap),
          awards: prizeSummary,
          createdAt: fmtDate(c.createdAt),
        };
      });

      const title = 'DANH SÁCH CUỘC THI KHỞI NGHIỆP SINH VIÊN';
      const filename = buildExportFilename('Danh_sach_cuoc_thi');
      const subtitle = buildFilterSubtitle(req.query, competitions.length);

      const workbook = buildReportWorkbook({
        sheetName: 'Danh sách cuộc thi',
        title,
        meta: subtitle,
        columns,
        rows,
      });

      return sendWorkbook(res, workbook, filename);
    } catch (e) { next(e); }
  },
};

module.exports = competitionController;
module.exports.handleUploadBanner = handleUploadBanner;
module.exports.bannerUpload = bannerUpload;
module.exports.handleExportCompetitionsExcel = competitionController.handleExportCompetitionsExcel;