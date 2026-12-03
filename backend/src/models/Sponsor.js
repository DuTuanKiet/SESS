const mongoose = require('mongoose');

const sponsorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, trim: true, default: '' },
    logoUrl: { type: String, trim: true, default: '' },
    taxCode: { type: String, trim: true, uppercase: true, unique: true, sparse: true, set: (value) => String(value ?? '').trim() || undefined },
    type: {
      type: String,
      enum: ['ENTERPRISE', 'INVESTMENT_FUND', 'ALUMNI', 'SOCIAL_ORG', 'INTERNAL_UNIT', 'INDIVIDUAL'],
      default: 'ENTERPRISE',
    },
    industry: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    website: { type: String, trim: true, default: '' },
    partnershipStatus: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'PENDING', 'TERMINATED'],
      default: 'ACTIVE',
    },
    legalRepName: { type: String, trim: true, default: '' },
    legalRepPosition: { type: String, trim: true, default: '' },
    legalRepPhone: { type: String, trim: true, default: '' },
    legalRepEmail: { type: String, lowercase: true, trim: true, default: '' },
    contactPersonName: { type: String, trim: true, default: '' },
    contactPersonPosition: { type: String, trim: true, default: '' },
    contactPersonPhone: { type: String, trim: true, default: '' },
    contactPersonEmail: { type: String, lowercase: true, trim: true, default: '' },
    notes: { type: String, default: '' },
    extraFields: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    extraFieldLabels: { type: Map, of: String, default: {} },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'sponsors' }
);

module.exports = mongoose.model('Sponsor', sponsorSchema);
