const ContactMessage = require('../models/ContactMessage');
const ApiError = require('../utils/apiError');
const { escapeRegex } = require('../utils/validation');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');

const listContactMessages = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      const r = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ fullName: r }, { email: r }, { subject: r }, { message: r }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      ContactMessage.countDocuments(filter),
    ]);
    res.json({ success: true, data: { items, total, page: Number(page), limit: Number(limit) } });
  } catch (e) { next(e); }
};

const updateContactMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;
    const update = {};
    if (status) update.status = status;
    if (adminNote !== undefined) update.adminNote = adminNote;
    if (status === 'RESOLVED') { update.resolvedBy = req.user._id; update.resolvedAt = new Date(); }
    const before = await ContactMessage.findById(id).lean();
    const doc = await ContactMessage.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!doc) throw ApiError.notFound('Không tìm thấy tin nhắn liên hệ.');
    await logAuditAction({
      actor: req.user,
      action: AUDIT_ACTIONS.UPDATE_CONTACT_MESSAGE,
      targetEntity: AUDIT_ENTITIES.CONTACT_MESSAGES,
      targetId: doc._id,
      oldValues: before ? { status: before.status, adminNote: before.adminNote } : null,
      newValues: { status: doc.status, adminNote: doc.adminNote },
      req,
    });
    res.json({ success: true, data: doc, message: 'Đã cập nhật.' });
  } catch (e) { next(e); }
};

const deleteContactMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doc = await ContactMessage.findByIdAndDelete(id).lean();
    if (!doc) throw ApiError.notFound('Không tìm thấy tin nhắn liên hệ.');
    await logAuditAction({
      actor: req.user,
      action: AUDIT_ACTIONS.DELETE_CONTACT_MESSAGE,
      targetEntity: AUDIT_ENTITIES.CONTACT_MESSAGES,
      targetId: doc._id,
      oldValues: { fullName: doc.fullName, email: doc.email, subject: doc.subject, status: doc.status },
      req,
    });
    res.json({ success: true, message: 'Đã xóa.' });
  } catch (e) { next(e); }
};

module.exports = { listContactMessages, updateContactMessage, deleteContactMessage };