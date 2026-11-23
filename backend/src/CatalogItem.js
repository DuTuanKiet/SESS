const mongoose = require('mongoose');

/**
 * Catalog Item - danh mục hệ thống dùng chung.
 * Hỗ trợ 3 loại: PROJECT_CATEGORY, EVIDENCE_TYPE, FACULTY.
 * Mỗi loại có các trường chung: code, name, description, allowedExtensions,
 * maxSizeMb, displayOrder, isActive, metadata, createdBy/updatedBy.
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
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Tên danh mục là bắt buộc'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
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
    toJSON: {
      virtuals: true,
      transform: (_doc, returnedObject) => {
        delete returnedObject.__v;
        return returnedObject;
      },
    },
  },
);

// Unique compound index: 1 mã chỉ được dùng cho 1 loại
catalogItemSchema.index({ type: 1, code: 1 }, { unique: true });

module.exports = mongoose.model('CatalogItem', catalogItemSchema);