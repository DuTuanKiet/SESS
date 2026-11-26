const { sendMail } = require('../services/mailerService');
const EmailLog = require('../models/EmailLog');
const ContactMessage = require('../models/ContactMessage');

const submitContact = async (req, res, next) => {
  try {
    const { fullName, email, subject, message } = req.body;
    const saved = await ContactMessage.create({ fullName, email, subject, message });
    try {
      await sendMail({ to: process.env.CONTACT_EMAIL || 'admin@example.com', subject: `[Liên hệ] ${subject}`, text: `${fullName} <${email}>\n\n${message}` });
    } catch { /* ignore */ }
    try { await EmailLog.create({ to: process.env.CONTACT_EMAIL || 'admin@example.com', subject, status: 'sent', meta: { from: email, fullName } }); } catch { /* ignore */ }
    res.status(201).json({ success: true, data: saved, message: 'Đã tiếp nhận thông tin liên hệ của bạn.' });
  } catch (e) { next(e); }
};

module.exports = { submitContact };
