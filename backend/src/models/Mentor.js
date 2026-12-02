const mongoose = require('mongoose');
const { MENTOR_STATUS, MENTOR_DEFAULT_MAX_PROJECTS } = require('../utils/constants');

/**
 * Hồ sơ Mentor (FR-MENTOR-01).
 * Được tự động khởi tạo (upsert) khi tài khoản có systemRole = 'MENTOR'.
 */
const mentorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    email: { type: String, lowercase: true, trim: true, default: '' },
    fullName: { type: String, trim: true, default: '' },
    /** Lĩnh vực chuyên môn, VD: ['AI', 'Fintech'] */
    expertise: { type: [String], default: [] },
    /** Lĩnh vực nhận hướng dẫn, VD: ['E-commerce', 'EdTech'] */
    fields: { type: [String], default: [] },
    maxProjects: { type: Number, default: MENTOR_DEFAULT_MAX_PROJECTS, min: 1 },
    status: { type: String, enum: Object.values(MENTOR_STATUS), default: MENTOR_STATUS.ACTIVE, index: true },
    staffCode: { type: String, trim: true, default: '' },
    faculty: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    position: { type: String, trim: true, default: '' },
    bio: { type: String, default: '' },
    availableTimeSlots: { type: [String], default: [] },
    academicTitle: { type: String, trim: true, default: '' },
    academicDegree: { type: String, trim: true, default: '' },
    taxCode: { type: String, trim: true, default: '' },
    bankAccountNumber: { type: String, trim: true, default: '' },
    bankName: { type: String, trim: true, default: '' },
    bankBranch: { type: String, trim: true, default: '' },
    accountHolderName: { type: String, trim: true, default: '' },
    extraFields: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    extraFieldLabels: { type: Map, of: String, default: {} },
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

module.exports = mongoose.model('Mentor', mentorSchema);
