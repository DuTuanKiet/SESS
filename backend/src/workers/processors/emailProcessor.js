const mailerService = require('../../services/mailerService');
const EmailLog = require('../../models/EmailLog');
const { JOB_NAMES } = require('../../queues/queueNames');

/**
 * Processor cho Email Queue (BullMQ).
 * Má»—i processor lÃ  hÃ m thuáº§n: nháº­n `data`, tráº£ vá» káº¿t quáº£ (khÃ´ng throw Ä‘á»ƒ job retry).
 * DÃ¹ng chung cho cáº£ 2 Ä‘Æ°á»ng: (1) cháº¡y qua BullMQ, (2) fallback inline khi thiáº¿u Redis.
 */

/** Gá»­i email biÃªn nháº­n sá»‘ cho 1 dá»± Ã¡n */
const processDigitalReceiptEmail = async (data) => {
  const { to, payload, userId } = data;
  await mailerService.sendDigitalReceiptEmail(to, payload, userId);
  return { sent: true, to, projectCode: payload?.projectCode ?? '' };
};

/** Gá»­i email biÃªn nháº­n sá»‘ hÃ ng loáº¡t (nhiá»u dá»± Ã¡n) - tÃ¡ch báº¡ch Ä‘á»ƒ khÃ´ng ngháº½n 1 láº§n gá»­i */
const processBulkDigitalReceiptEmail = async (data) => {
  const { items = [] } = data;
  const results = { total: items.length, sent: 0, failed: 0, errors: [] };

  for (const item of items) {
    try {
      await mailerService.sendDigitalReceiptEmail(item.to, item.payload, item.userId);
      results.sent += 1;
    } catch (error) {
      results.failed += 1;
      results.errors.push({ to: item.to, reason: error.message });
    }
  }

  return results;
};

/** Gá»­i email má»i tham gia dá»± Ã¡n */
const processProjectInvitationEmail = async (data) => {
  const { to, payload, userId } = data;
  await mailerService.sendProjectInvitationEmail(to, payload, userId);
  return { sent: true, to };
};

/** Gửi email chung (mentor/admin) */
const processGenericSend = async (data) => {
  const { to, subject, text, html, userId, mentorId, projectId, recipients } = data;
  await mailerService.sendMail({ to, subject, text, html, userId, metadata: { mentorId, projectId } });
  if (mentorId || projectId) {
    await EmailLog.create({
      userId: userId || mentorId || null,
      mentorId: mentorId || undefined,
      projectId: projectId || undefined,
      recipients: Array.isArray(recipients) ? recipients : (Array.isArray(to) ? to : [to]),
      subject: subject || '',
      content: text || html || '',
      status: 'SENT',
      provider: 'BULLMQ',
      sentAt: new Date(),
      metadata: { queued: true },
    });
  }
  return { sent: true, to };
};

/** Dispatcher theo tên job */
const EMAIL_PROCESSORS = {
  [JOB_NAMES.DIGITAL_RECEIPT]: processDigitalReceiptEmail,
  [JOB_NAMES.BULK_DIGITAL_RECEIPT]: processBulkDigitalReceiptEmail,
  [JOB_NAMES.PROJECT_INVITATION]: processProjectInvitationEmail,
  [JOB_NAMES.GENERIC_SEND]: processGenericSend,
};

/** HÃ m xá»­ lÃ½ chung cho Worker */
const processEmailJob = async (job) => {
  const processor = EMAIL_PROCESSORS[job.name];
  if (!processor) {
    throw new Error(`KhÃ´ng cÃ³ processor cho email job "${job.name}"`);
  }
  return processor(job.data);
};

module.exports = {
  processEmailJob,
  processDigitalReceiptEmail,
  processBulkDigitalReceiptEmail,
  processProjectInvitationEmail,
  processGenericSend,
  EMAIL_PROCESSORS,
};

