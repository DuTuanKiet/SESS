const CatalogItem = require('../models/CatalogItem');
const Project = require('../models/Project');
const User = require('../models/User');
const Competition = require('../models/Competition');
const UserProfile = require('../models/UserProfile');
const StudentWhitelist = require('../models/StudentWhitelist');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const { escapeRegex } = require('../utils/validation');
const { buildPagination } = require('../utils/pagination');
const ApiError = require('../utils/apiError');

/** Chuyển slug URL sang enum type */
function slugToType(slug) {
  const map = {
    'project-categories': 'PROJECT_CATEGORY',
    'evidence-types': 'EVIDENCE_TYPE',
    faculties: 'FACULTY',
  };
  return map[slug];
}

/** Chuyển enum type sang slug URL */
function typeToSlug(type) {
  const map = {
    PROJECT_CATEGORY: 'project-categories',
    EVIDENCE_TYPE: 'evidence-types',
    FACULTY: 'faculties',
  };
  return map[type];
}

/**
 * Lấy danh sách CatalogItem theo typeSlug.
 * @param {string} typeSlug - 'project-categories' | 'evidence-types' | 'faculties'
 * @param {object} opts - { page, limit, isActive, keyword }
 * @returns {Promise<{items: Array, pagination: object}>}
 */
async function listCatalogItems(typeSlug, { page = 1, limit = 20, isActive, keyword } = {}) {
  const type = slugToType(typeSlug);
  if (!type) {
    throw ApiError.badRequest('Loại danh mục không hợp lệ', 'INVALID_CATALOG_TYPE');
  }

  const query = { type };
  if (typeof isActive === 'boolean') query.isActive = isActive;
  if (keyword) {
    const safe = escapeRegex(keyword);
    query.$or = [{ name: { $regex: safe, $options: 'i' } }, { code: { $regex: safe, $options: 'i' } }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    CatalogItem.find(query)
      .sort({ displayOrder: 1, name: 1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    CatalogItem.countDocuments(query),
  ]);

  // Tính projectCount không phân biệt hoa/thường theo cả code lẫn name
  const norm = (v) => String(v || '').trim().toLowerCase().replace(/^khoa\s+/i, '');
  if (type === 'PROJECT_CATEGORY' || type === 'FACULTY') {
    const field = type === 'PROJECT_CATEGORY' ? 'category' : 'faculty';
    const norm = (v) => String(v || '').trim().toLowerCase().replace(/^khoa\s+/i, '');
    const rows = await Project.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
    const counts = new Map();
    for (const r of rows) {
      const k = norm(r._id);
      if (!k) continue;
      counts.set(k, (counts.get(k) || 0) + r.n);
    }
    for (const it of items) {
      const keys = [norm(it.code), norm(it.name)];
      it.projectCount = keys.reduce((sum, k) => sum + (counts.get(k) || 0), 0);
    }
  }

  if (type === 'FACULTY') {
    const UserProfile = require('../models/UserProfile');
    const StudentWhitelist = require('../models/StudentWhitelist');
    const upRows = await UserProfile.aggregate([{ $group: { _id: '$faculty', n: { $sum: 1 } } }]);
    const swRows = await StudentWhitelist.aggregate([{ $group: { _id: '$faculty', n: { $sum: 1 } } }]);
    const scounts = new Map();
    for (const r of [...upRows, ...swRows]) {
      const k = norm(r._id);
      if (!k) continue;
      scounts.set(k, (scounts.get(k) || 0) + r.n);
    }
    for (const it of items) {
      const keys = [norm(it.code), norm(it.name)];
      it.studentCount = keys.reduce((sum, k) => sum + (scounts.get(k) || 0), 0);
    }
  }
  return { items, pagination: buildPagination({ page: pageNum, limit: limitNum, total }) };
}

/**
 * Tạo CatalogItem mới.
 * @param {string} typeSlug
 * @param {object} payload - { code, name, description, allowedExtensions, maxSizeMb, displayOrder, isActive, metadata }
 * @param {object} actor - user document
 * @returns {Promise<CatalogItem>}
 */
async function createCatalogItem(typeSlug, payload, actor) {
  const type = slugToType(typeSlug);
  if (!type) {
    throw ApiError.badRequest('Loại danh mục không hợp lệ', 'INVALID_CATALOG_TYPE');
  }

  const exists = await CatalogItem.findOne({ type, code: payload.code.toUpperCase().trim() }).lean();
  if (exists) {
    throw ApiError.conflict('Mã danh mục đã tồn tại trong loại này', 'CATALOG_CODE_EXISTS');
  }

  const item = await CatalogItem.create({
    ...payload,
    type,
    code: payload.code.toUpperCase().trim(),
    createdBy: actor?._id ?? actor?.id ?? null,
    updatedBy: actor?._id ?? actor?.id ?? null,
  });

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CREATE_CATALOG,
    targetEntity: AUDIT_ENTITIES.CATALOGS,
    targetId: item._id,
    newValues: item.toObject(),
  });

  return item;
}

/**
 * Cập nhật CatalogItem.
 * @param {string} typeSlug
 * @param {string} id
 * @param {object} payload
 * @param {object} actor
 * @returns {Promise<CatalogItem>}
 */
async function updateCatalogItem(typeSlug, id, payload, actor) {
  const type = slugToType(typeSlug);
  if (!type) {
    throw ApiError.badRequest('Loại danh mục không hợp lệ', 'INVALID_CATALOG_TYPE');
  }

  const item = await CatalogItem.findOne({ _id: id, type });
  if (!item) {
    throw ApiError.notFound('Không tìm thấy danh mục', 'CATALOG_NOT_FOUND');
  }

  const oldValues = item.toObject();
  const allowedFields = [
    'code',
    'name',
    'description',
    'allowedExtensions',
    'maxSizeMb',
    'displayOrder',
    'isActive',
    'metadata',
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      if (field === 'code') {
        const normalized = payload.code.toUpperCase().trim();
        if (normalized !== item.code) await assertCatalogUnused(item);
        const exists = await CatalogItem.findOne({ type, code: normalized, _id: { $ne: id } }).lean();
        if (exists) {
          throw ApiError.conflict('Mã danh mục đã tồn tại trong loại này', 'CATALOG_CODE_EXISTS');
        }
        item.code = normalized;
      } else {
        item[field] = payload[field];
      }
    }
  }

  item.updatedBy = actor?._id ?? actor?.id ?? null;
  await item.save();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.UPDATE_CATALOG,
    targetEntity: AUDIT_ENTITIES.CATALOGS,
    targetId: item._id,
    oldValues,
    newValues: item.toObject(),
  });

  return item;
}

/**
 * Xóa CatalogItem (chặn nếu đang được tham chiếu).
 * @param {string} typeSlug
 * @param {string} id
 * @param {object} actor
 * @returns {Promise<void>}
 */
async function assertCatalogUnused(item) {
  const keys = [...new Set([item.code, item.name].filter(Boolean))];
  let references = [];
  if (item.type === 'PROJECT_CATEGORY') {
    references = await Promise.all([
      Project.exists({ category: { $in: keys } }),
      Competition.exists({ categories: { $in: keys } }),
    ]);
  } else if (item.type === 'FACULTY') {
    const query = { faculty: { $in: keys } };
    references = await Promise.all([
      Project.exists(query), User.exists(query), UserProfile.exists(query), StudentWhitelist.exists(query),
    ]);
  }
  if (references.some(Boolean)) {
    throw ApiError.conflict('Danh mục đang được sử dụng. Có thể ngừng sử dụng để giữ nguyên dữ liệu liên quan.', 'CATALOG_IN_USE');
  }
}

async function deleteCatalogItem(typeSlug, id, actor) {
  const type = slugToType(typeSlug);
  if (!type) {
    throw ApiError.badRequest('Loại danh mục không hợp lệ', 'INVALID_CATALOG_TYPE');
  }

  const item = await CatalogItem.findOne({ _id: id, type });
  if (!item) {
    throw ApiError.notFound('Không tìm thấy danh mục', 'CATALOG_NOT_FOUND');
  }

  await assertCatalogUnused(item);

  const oldValues = item.toObject();
  await item.deleteOne();

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.DELETE_CATALOG,
    targetEntity: AUDIT_ENTITIES.CATALOGS,
    targetId: id,
    oldValues,
  });
}

module.exports = {
  listCatalogItems,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  slugToType,
  typeToSlug,
};
