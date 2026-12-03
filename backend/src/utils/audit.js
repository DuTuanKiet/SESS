const AuditLog = require('../models/AuditLog');
const { getClientIp } = require('./getClientIp');
const { getCurrentRequest } = require('./requestContext');
const { AUDIT_ENTITIES, AUDIT_TARGETS, AUDIT_SEVERITY, USER_ROLES } = require('../utils/constants');

/**
 * Chuẩn hóa tên `targetEntity` khi ghi mới:
 * - Ưu tiên giá trị chuẩn trong AUDIT_ENTITIES.
 * - Chấp nhận AUDIT_TARGETS (alias backward-compatible) và map về AUDIT_ENTITIES.
 * - Các giá trị khác (dữ liệu cũ trong DB) giữ nguyên để truy vấn không mất dữ liệu.
 */
const normalizeTargetEntity = (targetEntity) => {
  if (!targetEntity) return '';
  if (AUDIT_ENTITIES[targetEntity] !== undefined) return AUDIT_ENTITIES[targetEntity];
  if (AUDIT_TARGETS[targetEntity] !== undefined) return AUDIT_TARGETS[targetEntity];
  return String(targetEntity);
};

/**
 * Chuẩn hóa actorRole về chữ thường khớp enum Model (admin, student, mentor, judge, system, teacher).
 */
const normalizeActorRole = (role) => {
  if (!role) return '';
  const lower = String(role).toLowerCase().trim();
  const validRoles = Object.values(USER_ROLES);
  return validRoles.includes(lower) ? lower : '';
};

/**
 * Ghi nhật ký thao tác trọng yếu (FR14) - Enterprise Immutable Audit Log.
 * Đây là MỘT ĐIỂM GHI NHẬT KÝ DUY NHẤT cho toàn hệ thống, hợp nhất 2 nhánh:
 * - FR01-FR04: qua `logAuditAction({ actor, action, targetEntity, targetId, oldValues, newValues, req })`
 * - FR05-FR08: qua `logAuditAction({ actor, action, targetEntity, targetId, oldValues, newValues, session })`
 *
 * Đây là hoạt động phụ trợ nên TUYỆT ĐỐI không được làm hỏng luồng nghiệp vụ:
 * mọi lỗi ghi log chỉ được in ra console.
 *
 * @param {object} params
 * @param {object|string} params.actor         User document (hoặc id) thực hiện hành động
 * @param {string} params.action               Mã hành động, VD: CHANGE_PROJECT_STATUS
 * @param {string} params.targetEntity         PROJECT | PROJECT_MEMBER | USER | MENTOR | EVALUATION_RUBRICS | ...
 * @param {object|string} params.targetId      Id của thực thể bị tác động
 * @param {object} [params.oldValues]          Giá trị trước khi thay đổi
 * @param {object} [params.newValues]          Giá trị sau khi thay đổi
 * @param {object} [params.req]                Express request (lấy IP, requestId)
 * @param {string} [params.ipAddress]          IP trực tiếp (không cần req)
 * @param {string} [params.requestId]          Request correlation ID
 * @param {object} [params.session]            Mongoose session (dùng trong transaction)
 * @param {string} [params.reason]             Lý do thay đổi (VD: đổi vai trò, khóa tài khoản)
 * @param {string} [params.actorRole]          Vai trò của người thực hiện (student/mentor/admin/judge)
 * @param {string} [params.severity]           INFO | WARNING | CRITICAL
 */
const omitSensitiveAuditValues = (value) => {
  if (Array.isArray(value)) return value.map(omitSensitiveAuditValues);
  if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => {
      const name = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      return !/^(password|passwordhash|token|tokenhash|accesstoken|refreshtokens?|resetpasswordtoken|otp|otphash|citizenid|cccd|dateofbirth|birthdate|bankname|bankbranch|bankaccountnumber|accountnumber|accountholder|accountholdername|stk|taxcode|taxid|mst|extrafields|extrafieldlabels)$/.test(name);
    })
    .map(([key, item]) => [key, omitSensitiveAuditValues(item)]));
};

const logAuditAction = async ({
  actor,
  action,
  targetEntity,
  targetId,
  oldValues,
  newValues,
  req,
  ipAddress,
  requestId,
  session,
  userAgent,
  reason,
  actorRole,
  severity,
} = {}) => {
  try {
    const createOptions = session ? { session } : {};

    const activeReq = req || getCurrentRequest();

    const actorId = actor?._id ?? actor ?? null;
    const actorEmail = actor?.email ?? '';
    const resolvedRole = normalizeActorRole(actorRole ?? actor?.role ?? actor?.systemRole ?? '');

    const [created] = await AuditLog.create(
      [
        {
          actorId,
          actorEmail,
          actorName: actor?.fullName ?? '',
          actorRole: resolvedRole,
          userId: actorId,
          action,
          targetEntity: normalizeTargetEntity(targetEntity),
          targetId: targetId ?? null,
          oldValues: omitSensitiveAuditValues(oldValues ?? null),
          newValues: omitSensitiveAuditValues(newValues ?? null),
          ipAddress: ipAddress || getClientIp(activeReq),
          userAgent: userAgent || activeReq?.get?.('user-agent') || activeReq?.headers?.['user-agent'] || '',
          requestId: requestId ?? (activeReq?.requestId ?? ''),
          reason: reason ? String(reason).trim() : '',
          severity: severity ?? AUDIT_SEVERITY.INFO,
          timestamp: new Date(),
        },
      ],
      createOptions,
    );

    return created;
  } catch (error) {
    console.error(`[AuditLog] Failed to write ${action} for ${targetEntity}: ${error.message}`);
  }
};

/**
 * Ghi nhiều Audit Log cùng lúc (dùng cho tác vụ hàng loạt).
 * Đẩy vào BullMQ để tránh ghi N lần riêng lẻ gây Write Lock trên MongoDB.
 * Khi không có Redis -> chạy inline bằng insertMany (1 lần ghi).
 *
 * @param {object[]} entries Danh sách entry cùng cấu trúc với logAuditAction
 */
const logAuditActions = async (entries = []) => {
  if (!Array.isArray(entries) || !entries.length) return { queued: false, skipped: true };

  try {
    const queueService = require('../services/queueService');
    return await queueService.enqueueAuditBatch(entries);
  } catch (error) {
    console.error(`[Audit] Không ghi được nhật ký hàng loạt: ${error.message}`);
    return { queued: false, error: error.message };
  }
};

module.exports = { logAuditAction, logAuditActions, normalizeTargetEntity, omitSensitiveAuditValues };