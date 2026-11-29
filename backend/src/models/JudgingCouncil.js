const mongoose = require('mongoose');

const judgingCouncilSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Tên hội đồng là bắt buộc'], trim: true, maxlength: 255 },
    decisionNumber: { type: String, required: [true, 'Số quyết định là bắt buộc'], trim: true, uppercase: true, maxlength: 100 },
    competitionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competition', required: true, index: true },
    roundNumber: { type: Number, required: true, min: 1 },
    chairEmail: { type: String, required: true, trim: true, lowercase: true },
    secretaryEmail: { type: String, required: true, trim: true, lowercase: true },
    memberEmails: { type: [String], default: [] },
    status: { type: String, enum: ['ACTIVE', 'CLOSED'], default: 'ACTIVE', index: true },
    note: { type: String, default: '', maxlength: 2000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'judging_councils' },
);

judgingCouncilSchema.index({ competitionId: 1, roundNumber: 1 });

module.exports = mongoose.model('JudgingCouncil', judgingCouncilSchema);