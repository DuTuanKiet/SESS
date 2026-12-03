const { createHash } = require('node:crypto');
const { Types } = require('mongoose');
const AuditLog = require('../../models/AuditLog');
const { normalizeTargetEntity, omitSensitiveAuditValues } = require('../../utils/audit');
const { JOB_NAMES } = require('../../queues/queueNames');

const processBatchAuditWrite = async (data, jobId) => {
  const { entries = [] } = data;
  if (!entries.length) return { inserted: 0 };

  const operations = await Promise.all(entries.map(async (entry, index) => {
    const legacyEventId = jobId == null ? undefined : createHash('sha256')
      .update(String(jobId) + ':' + index).digest('hex').slice(0, 24);
    const actorId = entry.actor?._id ?? entry.actor?.id ?? entry.actorId ?? entry.actor ?? null;
    const document = new AuditLog({
      _id: new Types.ObjectId(entry.eventId ?? legacyEventId),
      actorId,
      actorEmail: entry.actor?.email ?? entry.actorEmail ?? '',
      actorName: entry.actor?.fullName ?? entry.actorName ?? '',
      actorRole: entry.actor?.role ?? entry.actor?.systemRole ?? entry.actorRole ?? '',
      userId: actorId,
      action: entry.action,
      targetEntity: normalizeTargetEntity(entry.targetEntity),
      targetId: entry.targetId ?? null,
      oldValues: omitSensitiveAuditValues(entry.oldValues ?? null),
      newValues: omitSensitiveAuditValues(entry.newValues ?? null),
      ipAddress: entry.ipAddress ?? '',
      requestId: entry.requestId,
      userAgent: entry.userAgent,
      reason: entry.reason,
      severity: entry.severity,
      timestamp: entry.timestamp ?? new Date(),
    });
    await document.validate();
    const { _id, ...fields } = document.toObject();
    return { updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true } };
  }));

  const result = await AuditLog.bulkWrite(operations, { ordered: false });
  return { inserted: result.upsertedCount };
};

/** Dispatcher theo tên job */
const AUDIT_PROCESSORS = {
  [JOB_NAMES.BATCH_WRITE]: processBatchAuditWrite,
};

/** Hàm xử lý chung cho Worker */
const processAuditJob = async (job) => {
  const processor = AUDIT_PROCESSORS[job.name];
  if (!processor) {
    throw new Error(`Không có processor cho audit job "${job.name}"`);
  }
  return processor(job.data, job.id);
};

module.exports = {
  processAuditJob,
  processBatchAuditWrite,
  AUDIT_PROCESSORS,
};
