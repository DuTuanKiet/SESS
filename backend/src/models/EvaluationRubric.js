const mongoose = require('mongoose');
const { RUBRIC_STATUS } = require('../utils/constants');

// Loại biểu mẫu chấm điểm chính thức của CTUT
const RUBRIC_FORM_TYPES = Object.freeze({
  ARTICLE: 'ARTICLE',
  POSTER: 'POSTER',
  PITCHING: 'PITCHING',
});

// Schema tiêu chí con (Criterion Subdocument)
const criterionSchema = new mongoose.Schema({
  code: { type: String, default: '', trim: true },
  groupNo: { type: Number, default: 0 },
  groupTitle: { type: String, default: '', trim: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  weight: { type: Number, required: true, min: 0, max: 100 },
  minScore: { type: Number, default: 0, min: 0 },
  maxScore: { type: Number, default: 10, min: 1 },
  order: { type: Number, default: 0 },
});

// Chốt chặn Data Guard: Điểm tối thiểu luôn phải nhỏ hơn điểm tối đa
criterionSchema.pre('validate', function (next) {
  if (this.minScore !== undefined && this.maxScore !== undefined && this.minScore >= this.maxScore) {
    const err = new Error(`Điểm tối thiểu (${this.minScore}) phải nhỏ hơn điểm tối đa (${this.maxScore}).`);
    if (typeof next === 'function') return next(err);
    throw err;
  }
  if (typeof next === 'function') next();
});

// Schema bộ tiêu chí chính
const evaluationRubricSchema = new mongoose.Schema(
  {
    code: { type: String, default: '', trim: true, index: true },
    formType: {
      type: String,
      enum: Object.values(RUBRIC_FORM_TYPES),
      default: undefined,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    version: { type: Number, default: 1, required: true },
    rootRubricId: { type: mongoose.Schema.Types.ObjectId, ref: 'EvaluationRubric', default: null, index: true },
    previousVersionId: { type: mongoose.Schema.Types.ObjectId, ref: 'EvaluationRubric', default: null },
    status: { type: String, enum: Object.values(RUBRIC_STATUS), default: RUBRIC_STATUS.DRAFT, index: true },
    criteria: [criterionSchema],
    totalWeight: { type: Number, default: 0 },
    maxTotalScore: { type: Number, default: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

// Tự động gán rootRubricId bằng chính _id nếu là bản ghi gốc (chưa có rootRubricId)
evaluationRubricSchema.pre('save', function (next) {
  if (!this.rootRubricId) {
    this.rootRubricId = this._id;
  }
  if (typeof next === 'function') next();
});

evaluationRubricSchema.index({ rootRubricId: 1, version: -1 });

module.exports = mongoose.model('EvaluationRubric', evaluationRubricSchema);
module.exports.RUBRIC_FORM_TYPES = RUBRIC_FORM_TYPES;