const mongoose = require('mongoose');

const sponsorDeliverableSchema = new mongoose.Schema(
  {
    sponsorCompetitionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SponsorCompetition', required: true },
    benefitName: {
      type: String,
      enum: [
        'LOGO_BACKDROP', 'LOGO_WEBSITE', 'LOGO_STANDEE', 'LOGO_TSHIRT', 'PR_ARTICLE', 'PR_SOCIAL',
        'BOOTH_STANDARD', 'BOOTH_PREMIUM', 'JUDGE_SEAT', 'AWARD_PRESENTER', 'SPEAKING_SLOT',
        'CERTIFICATE_APPRECIATION', 'MEMORABILIA', 'THANK_YOU_LETTER', 'STUDENT_INTERNSHIP',
        'STUDENT_SCHOLARSHIP', 'CUSTOM',
      ],
      default: 'CUSTOM',
    },
    customBenefitName: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'WAIVED', 'NOT_APPLICABLE'], default: 'PENDING' },
    completedAt: { type: Date, default: null },
    evidenceUrl: { type: String, default: '' },
    evidenceNote: { type: String, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'sponsor_deliverables' }
);

module.exports = mongoose.model('SponsorDeliverable', sponsorDeliverableSchema);
