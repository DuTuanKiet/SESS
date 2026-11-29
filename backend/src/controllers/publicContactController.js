const { sendMail } = require('../services/mailerService');
const EmailLog = require('../models/EmailLog');
const ContactMessage = require('../models/ContactMessage');

const submitContact = async (req, res, next) => {
  try {
    const { fullName, email, subject, message } = req.body;
    const saved = await ContactMessage.create({ fullName, email, subject, message });
    const recipient = process.env.CONTACT_EMAIL || 'admin@example.com';
    const content = `${fullName} <${email}>\n\n${message}`;
    try {
      await sendMail({ to: recipient, subject: `[Liên hệ] ${subject}`, text: content });
      await EmailLog.create({
        recipients: [recipient],
        subject: `[Liên hệ] ${subject}`,
        content,
        status: 'SENT',
        provider: 'SMTP',
        metadata: { from: email, fullName },
      });
    } catch (sendError) {
      await EmailLog.create({
        recipients: [recipient],
        subject: `[Liên hệ] ${subject}`,
        content,
        status: 'FAILED',
        provider: 'SMTP',
        error: String(sendError?.message || sendError),
        metadata: { from: email, fullName },
      });
    }
    res.status(201).json({ success: true, data: saved, message: 'Đã tiếp nhận thông tin liên hệ của bạn.' });
  } catch (e) { next(e); }
};

module.exports = { submitContact };
