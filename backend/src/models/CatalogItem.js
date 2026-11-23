const mongoose = require('mongoose');

/**
 * Danh mục hệ thống: loại dự án, loại minh chứng, khoa.
 * type + code tạo nên unique compound index.
 */
const catalogItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['PROJECT_CATEGORY', 'EVIDENCE_TYPE', 'FACULTY'],
      required: [true, 'Loại danh mục là bắt buộc'],
      index: true,
    },
    code: {
      type: String,
      required: [true, 'Mã danh mục là bắt buộc'],
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    name: {
      type: String,
      required: [true, 'Tên danh mục là bắt buộc'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    allowedExtensions: {
      type: [String],
      default: [],
    },
    maxSizeMb: {
      type: Number,
      default: 10,
      min: 0,
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

catalogItemSchema.index({ type: 1, code: 1 }, { unique: true });

module.exports = mongoose.model('CatalogItem', catalogItemSchema);