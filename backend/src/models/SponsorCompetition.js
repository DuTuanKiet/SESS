const mongoose = require('mongoose');

const sponsorCompetitionSchema = new mongoose.Schema(
  {
    sponsorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sponsor', required: true },
    competitionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competition', required: true },
    year: { type: Number, required: true },
    tier: {
      type: String,
      enum: ['DIAMOND', 'GOLD', 'SILVER', 'BRONZE', 'MEDIA', 'IN_KIND', 'SCHOLARSHIP'],
      default: 'BRONZE',
    },
    committedCash: { type: Number, default: 0, min: 0 },
    receivedCash: { type: Number, default: 0, min: 0 },
    inKindDescription: { type: String, default: '' },
    inKindValue: { type: Number, default: 0, min: 0 },
    inKindReceived: { type: Boolean, default: false },
    contractNumber: { type: String, trim: true, default: '' },
    contractDate: { type: Date, default: null },
    disbursementStatus: {
      type: String,
      enum: ['COMMITTED', 'PARTIAL', 'COMPLETED', 'CANCELLED'],
      default: 'COMMITTED',
    },
    documents: [
      {
        name: { type: String, default: '' },
        url: { type: String, default: '' },
        type: { type: String, enum: ['CONTRACT', 'INVOICE', 'RECEIPT', 'MOU', 'OTHER'], default: 'OTHER' },
        uploadedAt: { type: Date, default: Date.now },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      },
    ],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'sponsor_competitions' }
);

sponsorCompetitionSchema.index({ sponsorId: 1, competitionId: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('SponsorCompetition', sponsorCompetitionSchema);
