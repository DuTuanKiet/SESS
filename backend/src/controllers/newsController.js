const publicNewsEvents = require('../services/publicNewsEvents');
const News = require('../models/News');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const { slugify } = require('../utils/slugify');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_SEVERITY } = require('../utils/constants');

const newsController = {
  /**
   * GET /api/v1/admin/news (Admin)
   * Danh sách toàn bộ tin tức (bao gồm nháp) để Quản trị quản lý: phân trang, tìm kiếm, lọc thể loại.
   */
  handleListAdminNews: async (req, res, next) => {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const category = req.query.category ? String(req.query.category).trim() : '';
      const search = req.query.keyword ? String(req.query.keyword).trim() : '';

      const q = {};
      if (category) q.category = category;
      if (search) {
        q.$or = [
          { title: { $regex: search, $options: 'i' } },
          { slug: { $regex: search, $options: 'i' } },
          { summary: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
        ];
      }

      const [items, total] = await Promise.all([
        News.find(q)
          .sort({ isPinned: -1, pinnedAt: -1, publishedAt: -1, createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        News.countDocuments(q),
      ]);

      return res.status(200).json({
        success: true,
        message: 'Lấy danh sách tin tức quản trị thành công.',
        data: items,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
      });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * GET /api/v1/news - public
 * Danh sách tin tức đã xuất bản (public).
 */
  getNews: async (req, res, next) => {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const category = req.query.category ? String(req.query.category).trim() : '';

      const filter = { isPublished: true };
      if (req.query.pinned === 'true') filter.isPinned = true;
      if (category) filter.category = category;

      const [items, total] = await Promise.all([
        News.find(filter)
          .sort({ isPinned: -1, pinnedAt: -1, publishedAt: -1, createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        News.countDocuments(filter),
      ]);

      return res.status(200).json({
        success: true,
        message: 'Lay danh sach tin tuc thanh cong.',
        data: items,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
      });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * GET /api/v1/news/:idOrSlug
   * Chi tiết tin tức theo ID hoặc slug (public).
   */
  getNewsById: async (req, res, next) => {
    try {
      const { idOrSlug } = req.params;
      let item = null;
      if (/^[0-9a-fA-F]{24}$/.test(idOrSlug)) {
        item = await News.findOne({ _id: idOrSlug, isPublished: true }).lean();
      }
      if (!item) {
        item = await News.findOne({ slug: String(idOrSlug).toLowerCase(), isPublished: true }).lean();
      }
      if (!item) throw ApiError.notFound('Khong tim thay tin tuc', 'NEWS_NOT_FOUND');

      return res.status(200).json({
        success: true,
        message: 'Lay chi tiet tin tuc thanh cong.',
        data: item,
      });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * POST /api/v1/admin/news  (Admin)
   * Tạo tin tức.
   */
  createNews: async (req, res, next) => {
    try {
      const b = req.body || {};
      if (!b.title || !String(b.title).trim()) throw ApiError.badRequest('Thieu tieu de tin tuc', 'NEWS_TITLE_REQUIRED');

      const slug = b.slug ? slugify(b.slug) : slugify(b.title);

      const payload = {
        title: String(b.title).trim(),
        slug,
        summary: b.summary ? String(b.summary).trim() : '',
        content: b.content ? String(b.content).trim() : '',
        thumbnailUrl: b.thumbnailUrl ? String(b.thumbnailUrl).trim() : '',
        category: b.category ? String(b.category).trim() : 'Thong bao',
        isPublished: b.isPublished === true,
        isPinned: b.isPinned === true,
        authorId: (req.user && (req.user.id || req.user._id)) || null,
      };
      if (payload.isPublished) payload.publishedAt = b.publishedAt ? new Date(b.publishedAt) : new Date();
      if (payload.isPinned) payload.pinnedAt = new Date();

      const item = await News.create(payload);
      if (item.isPublished) publicNewsEvents.publish();
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.CREATE_NEWS,
        targetEntity: AUDIT_ENTITIES.NEWS,
        targetId: item._id,
        oldValues: null,
        newValues: item.toObject(),
        req,
        severity: AUDIT_SEVERITY.INFO,
      });
      return res.status(201).json({ success: true, message: 'Tao tin tuc thanh cong.', data: item });
    } catch (err) {
      if (err && err.code === 11000) return next(ApiError.conflict('Slug tin tuc da ton tai', 'NEWS_SLUG_DUPLICATE'));
      return next(err);
    }
  },

  /**
   * PUT /api/v1/admin/news/:id  (Admin)
   * Cập nhật tin tức.
   */
  updateNews: async (req, res, next) => {
    try {
      const item = await News.findById(req.params.id);
      if (!item) throw ApiError.notFound('Khong tim thay tin tuc', 'NEWS_NOT_FOUND');

      const wasPublished = item.isPublished;
      const b = req.body || {};
      const fields = ['title', 'slug', 'summary', 'content', 'thumbnailUrl', 'category', 'isPublished', 'publishedAt', 'isPinned'];
      for (const f of fields) {
        if (b[f] !== undefined) item[f] = b[f];
      }
      if (b.title && !b.slug && item.slug === undefined) {
        item.slug = slugify(b.title);
      }
      if (item.isPublished && !item.publishedAt) item.publishedAt = new Date();
      if (item.isPublished === false) item.publishedAt = null;
      if (item.isPinned === true && !item.pinnedAt) item.pinnedAt = new Date();
      if (item.isPinned === false) item.pinnedAt = null;

      await item.save();
      if (wasPublished || item.isPublished) publicNewsEvents.publish();
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.UPDATE_NEWS,
        targetEntity: AUDIT_ENTITIES.NEWS,
        targetId: item._id,
        oldValues: null,
        newValues: item.toObject(),
        req,
        severity: AUDIT_SEVERITY.INFO,
      });
      return res.status(200).json({ success: true, message: 'Cap nhat tin tuc thanh cong.', data: item });
    } catch (err) {
      if (err && err.code === 11000) return next(ApiError.conflict('Slug tin tuc da ton tai', 'NEWS_SLUG_DUPLICATE'));
      return next(err);
    }
  },

  /**
   * DELETE /api/v1/admin/news/:id  (Admin)
   * Xóa tin tức.
   */
  deleteNews: async (req, res, next) => {
    try {
      const item = await News.findByIdAndDelete(req.params.id);
      if (item?.isPublished) publicNewsEvents.publish();
      if (!item) throw ApiError.notFound('Khong tim thay tin tuc', 'NEWS_NOT_FOUND');
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.DELETE_NEWS,
        targetEntity: AUDIT_ENTITIES.NEWS,
        targetId: req.params.id,
        oldValues: item.toObject(),
        newValues: null,
        req,
        severity: AUDIT_SEVERITY.WARNING,
      });
      return res.status(200).json({ success: true, message: 'Xoa tin tuc thanh cong.', data: { id: req.params.id } });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * PATCH /api/v1/news/:id/pin  (Admin)
   * Bật/tắt ghim tin tức lên đầu danh sách.
   */
  togglePin: async (req, res, next) => {
    try {
      const item = await News.findById(req.params.id);
      if (!item) throw ApiError.notFound('Khong tim thay tin tuc', 'NEWS_NOT_FOUND');

      item.isPinned = !item.isPinned;
      if (item.isPinned) item.pinnedAt = new Date();
      else item.pinnedAt = null;

      await item.save();
      if (item.isPublished) publicNewsEvents.publish();
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.UPDATE_NEWS,
        targetEntity: AUDIT_ENTITIES.NEWS,
        targetId: item._id,
        oldValues: null,
        newValues: { isPinned: item.isPinned, pinnedAt: item.pinnedAt },
        req,
        severity: AUDIT_SEVERITY.INFO,
      });

      return res.status(200).json({
        success: true,
        message: item.isPinned ? 'Đã ghim tin tức lên đầu.' : 'Đã bỏ ghim tin tức.',
        data: item,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = newsController;