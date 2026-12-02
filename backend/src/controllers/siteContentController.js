const SiteContent = require('../models/SiteContent');
const { DEFAULT_SITE_CONTENT } = require('../constants/defaultSiteContent');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_SEVERITY } = require('../utils/constants');
const ApiError = require('../utils/apiError');
const { sectionsSchemaMap, titleSchema, subtitleSchema } = require('../validations/siteContentValidation');

const getDefaultContent = (key) => {
  return DEFAULT_SITE_CONTENT[key] || { key, title: '', subtitle: '', sections: {} };
};

function deepMerge(target, source) {
  if (!source || typeof source !== 'object') return source;
  if (Array.isArray(source)) return [...source];
  const out = Array.isArray(target) ? [...target] : { ...target };
  for (const [k, v] of Object.entries(source)) {
    if (v !== undefined && v !== null && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

const mergeWithDefaults = (key, dbContent) => {
  const defaults = getDefaultContent(key);
  if (!dbContent) return defaults;

  const merged = { ...defaults };
  if (dbContent.title) merged.title = dbContent.title;
  if (dbContent.subtitle) merged.subtitle = dbContent.subtitle;
  if (dbContent.sections && Object.keys(dbContent.sections).length > 0) {
    merged.sections = deepMerge(defaults.sections || {}, dbContent.sections);
  }
  merged.updatedAt = dbContent.updatedAt;
  merged.updatedBy = dbContent.updatedBy;
  return merged;
};

async function getPublicSiteContent(req, res, next) {
  try {
    const { key } = req.params;
    const content = await SiteContent.findOne({ key }).lean();

    if (!content) {
      res.set('Cache-Control', 'no-store');
      return res.json({
        success: true,
        data: getDefaultContent(key),
      });
    }

    const merged = mergeWithDefaults(key, content);
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: merged });
  } catch (e) {
    next(e);
  }
}

async function getAllAdminSiteContent(req, res, next) {
  try {
    const contents = await SiteContent.find().lean();
    const result = {};

    for (const key of ['home', 'footer', 'rules', 'about', 'support', 'criteria_notes', 'contact_info']) {
      const found = contents.find((c) => c.key === key);
      result[key] = mergeWithDefaults(key, found);
    }

    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: result });
  } catch (e) {
    next(e);
  }
}

async function updateSiteContent(req, res, next) {
  try {
    const { key } = req.params;
    const { title, subtitle, sections } = req.body;

    // Validate title/subtitle (không có .default('') khi update)
    const titleResult = titleSchema.safeParse(title);
    const subtitleResult = subtitleSchema.safeParse(subtitle);
    if (!titleResult.success) throw ApiError.badRequest('Tiêu đề không hợp lệ', 'INVALID_TITLE');
    if (!subtitleResult.success) throw ApiError.badRequest('Phụ đề không hợp lệ', 'INVALID_SUBTITLE');

    // Validate sections theo schema của key
    const sectionsSchema = sectionsSchemaMap[key];
    if (!sectionsSchema) {
      throw ApiError.badRequest('Khóa nội dung không hợp lệ', 'INVALID_CONTENT_KEY');
    }
    const sectionsResult = sectionsSchema.safeParse(sections ?? {});
    if (!sectionsResult.success) {
      const errors = sectionsResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ');
      throw ApiError.badRequest(`Sections không hợp lệ: ${errors}`, 'INVALID_SECTIONS');
    }

    const existing = await SiteContent.findOne({ key }).lean();
    const oldValues = existing ? { title: existing.title, subtitle: existing.subtitle, sections: existing.sections } : null;

    // Deep-merge sections vào bản hiện có để 2 khối chỉnh cùng key (ví dụ 'home')
    // không bị ghi đè lẫn nhau khi mỗi lần bấm Lưu chỉ gửi một phần fields.
    const mergedSections = deepMerge(existing?.sections ?? {}, sectionsResult.data ?? {});

    const updated = await SiteContent.findOneAndUpdate(
      { key },
      {
        $set: {
          ...(titleResult.data !== undefined ? { title: titleResult.data } : {}),
          ...(subtitleResult.data !== undefined ? { subtitle: subtitleResult.data } : {}),
          sections: mergedSections,
          updatedBy: req.user._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    await logAuditAction({
      actor: req.user,
      action: AUDIT_ACTIONS.UPDATE_SITE_CONTENT,
      targetEntity: AUDIT_ENTITIES.CATALOGS,
      targetId: updated._id,
      oldValues,
      newValues: { title: updated.title, subtitle: updated.subtitle, sections: updated.sections },
      req,
      reason: `Cập nhật nội dung trang ${key}`,
      severity: AUDIT_SEVERITY.INFO,
    });

    const merged = mergeWithDefaults(key, updated);
    res.json({ success: true, data: merged, message: 'Đã cập nhật nội dung thành công.' });
  } catch (e) {
    next(e);
  }
}

async function resetSiteContent(req, res, next) {
  try {
    const { key } = req.params;

    if (!DEFAULT_SITE_CONTENT[key]) {
      throw ApiError.notFound('Khóa nội dung không hợp lệ.');
    }

    const existing = await SiteContent.findOne({ key }).lean();
    const oldValues = existing ? { title: existing.title, subtitle: existing.subtitle, sections: existing.sections } : null;

    const defaults = getDefaultContent(key);
    const updated = await SiteContent.findOneAndUpdate(
      { key },
      {
        $set: {
          title: defaults.title,
          subtitle: defaults.subtitle,
          sections: defaults.sections,
          updatedBy: req.user._id,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    await logAuditAction({
      actor: req.user,
      action: AUDIT_ACTIONS.UPDATE_SITE_CONTENT,
      targetEntity: AUDIT_ENTITIES.CATALOGS,
      targetId: updated._id,
      oldValues,
      newValues: { title: updated.title, subtitle: updated.subtitle, sections: updated.sections },
      req,
      reason: `Khôi phục nội dung mặc định cho trang ${key}`,
      severity: AUDIT_SEVERITY.WARNING,
    });

    const merged = mergeWithDefaults(key, updated);
    res.json({ success: true, data: merged, message: 'Đã khôi phục nội dung mặc định thành công.' });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getPublicSiteContent,
  getAllAdminSiteContent,
  updateSiteContent,
  resetSiteContent,
};