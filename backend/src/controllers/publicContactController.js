const { sendMail } = require('../services/mailerService');
const EmailLog = require('../models/EmailLog');

const submitContact = async (req, res, next) => {
  try {
    const { fullName, email, subject, message } = req.body;
    try {
      await sendMail({ to: process.env.CONTACT_EMAIL || 'admin@example.com', subject: `[Liên hệ] ${subject}`, text: `${fullName} <${email}>\n\n${message}` });
    } catch (e) { /* ignore */ }
    try { await EmailLog.create({ to: process.env.CONTACT_EMAIL || 'admin@example.com', subject, status: 'sent', meta: { from: email, fullName } }); } catch (e) { /* ignore */ }
    res.status(201).json({ success: true, message: 'Đã tiếp nhận thông tin liên hệ của bạn.' });
  } catch (e) { next(e); }
};

module.exports = { submitContact };
