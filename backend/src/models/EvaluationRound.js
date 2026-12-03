const mongoose = require('mongoose');
const { SUBMISSION_FILE_TYPES } = require('../utils/constants');

const evaluationRoundSchema = new mongoose.Schema(
  {
    roundNumber: { type: Number, required: true },
    roundName: { type: String, required: true, trim: true },
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: 'EvaluationRubric', default: null },
    /** Cuộc thi sở hữu vòng này (nếu là vòng thi của cuộc thi admin) */
    competitionId: { type: mongoose.Schema.Types.ObjectId, index: true, default: null },
    /** Tên bộ tiêu chí (dành cho vòng thi cấp cuộc thi, không bắt buộc gắn rubricId) */
    rubricName: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN', index: true },
    stageType: {
      type: String,
      enum: ['PRELIM', 'SEMI', 'FINAL', 'OTHER'],
      default: 'OTHER',
      index: true,
    },
    description: { type: String, trim: true, default: '' },
    requiredSubmissionFiles: [{ type: String, enum: Object.keys(SUBMISSION_FILE_TYPES) }],
    submissionOpenAt: { type: Date, default: null, index: true },
    submissionCloseAt: { type: Date, default: null, index: true },
    scoringOpenAt: { type: Date, default: null },
    scoringCloseAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    appealOpenAt: { type: Date, default: null },
    appealCloseAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

evaluationRoundSchema.index({ stageType: 1, status: 1, submissionOpenAt: 1, submissionCloseAt: 1 });

evaluationRoundSchema.pre('validate', function validateAppealWindow() {
  if (this.appealOpenAt && this.appealCloseAt && this.appealOpenAt >= this.appealCloseAt) {
    this.invalidate('appealCloseAt', 'Thời điểm đóng phúc khảo phải sau thời điểm mở.');
  }
});

evaluationRoundSchema.statics.isAppealWindowOpen = function isAppealWindowOpen(round, now = new Date()) {
  return Boolean(round?.isPublished && (!round.appealOpenAt || now >= round.appealOpenAt) &&
    (!round.appealCloseAt || now <= round.appealCloseAt));
};

module.exports = mongoose.model('EvaluationRound', evaluationRoundSchema);
