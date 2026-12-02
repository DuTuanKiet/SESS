const mongoose = require('mongoose');

const sponsorContactLogSchema = new mongoose.Schema(
  {
    sponsorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sponsor', required: true },
    contactDate: { type: Date, default: Date.now },
    contactType: { type: String, enum: ['MEETING', 'CALL', 'EMAIL', 'EVENT', 'OTHER'], default: 'OTHER' },
    participants: { type: [String], default: [] },
    summary: { type: String, default: '' },
    actionItems: { type: [String], default: [] },
    attachments: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'sponsor_contact_logs' }
);

module.exports = mongoose.model('SponsorContactLog', sponsorContactLogSchema);
