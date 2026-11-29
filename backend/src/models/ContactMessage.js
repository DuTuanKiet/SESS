const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: ['NEW', 'IN_PROGRESS', 'RESOLVED'], default: 'NEW', index: true },
    adminNote: { type: String, trim: true, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { collection: 'contact_messages', versionKey: false, timestamps: true },
);

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
module.exports.CONTACT_STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED'];
