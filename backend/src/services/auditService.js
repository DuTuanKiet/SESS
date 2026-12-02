const { logAuditAction } = require('../utils/audit');

/**
 * Ghi vết thao tác quản trị con người vào AuditLogs (FR05-FR08).
 * Delegates sang utils/audit.js (nguồn duy nhất) để đảm bảo IP + actorId luôn được ghi.
 * Hỗ trợ Mongoose session cho transaction.
 *
 * @param {object} params
 * @param {object|string} params.actor         User document (hoặc id) thực hiện hành động - ưu tiên object đầy đủ để lấy email/role
 * @param {string} params.action               Mã hành động, VD: CHANGE_PROJECT_STATUS
 * @param {string} params.targetEntity         Thực thể bị tác động
 * @param {object|string} params.targetId      ID thực thể
 * @param {object} [params.oldValues]
 * @param {object} [params.newValues]
 * @param {object} [params.session]            Mongoose session (transaction)
 * @param {object} [params.req]                Express request (lấy IP)
 * @param {string} [params.reason]             Lý do thay đổi (VD: đổi vai trò, khóa tài khoản)
 * @param {string} [params.actorRole]          Vai trò của người thực hiện (student/mentor/admin/judge)
 * @param {string} [params.severity]           INFO | WARNING | CRITICAL
 */
async function createAuditLog({
  actor,
  userId, // backward compatibility
  action,
  targetEntity,
  targetId,
  oldValues = null,
  newValues = null,
  session = null,
  req,
  reason,
  actorRole,
  severity,
} = {}) {
  // Hỗ trợ cả actor (object User đầy đủ) và userId (string) để tương thích ngược
  const effectiveActor = actor ?? userId;
  return logAuditAction({
    actor: effectiveActor,
    action,
    targetEntity,
    targetId,
    oldValues,
    newValues,
    session,
    req,
    reason,
    actorRole,
    severity,
  });
}

module.exports = { createAuditLog };
