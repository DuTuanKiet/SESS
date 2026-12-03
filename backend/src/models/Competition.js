const mongoose = require('mongoose');

/**
 * Competition - Quản lý cuộc thi (Enterprise Edition).
 *
 * Là thực thể cao nhất trong hệ thống, bao trùm các EvaluationRound,
 * Project tham gia và VotingCampaign (bình chọn công khai).
 *
 * Luồng trạng thái: DRAFT -> UPCOMING -> OPEN -> JUDGING -> COMPLETED -> ARCHIVED.
 * Chuyển ngược từ ARCHIVED bị Blocked (dữ liệu đã được lưu trữ).
 */
const competitionSchema = new mongoose.Schema(
  {
    /** Mã cuộc thi duy nhất, VD: SESS-2026-001 */
    code: {
      type: String,
      required: [true, 'Mã cuộc thi là bắt buộc'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    /** Tên cuộc thi */
    name: {
      type: String,
      required: [true, 'Tên cuộc thi là bắt buộc'],
      trim: true,
      maxlength: 255,
    },
    /** Slug thân thiện với SEO */
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    /** Mùa thi / Niên khóa, VD: 2026-2027 */
    season: { type: String, trim: true, default: '', index: true },
    /** Mô tả chi tiết */
    description: { type: String, trim: true, default: '', maxlength: 4000 },
    /** Qui chế cuộc thi (HTML/Markdown) */
    rules: { type: String, trim: true, default: '', maxlength: 10000 },
    /** Danh mục dự án tham gia (mảng chuỗi) */
    categories: { type: [String], default: [], trim: true, index: true },
    /** Giải thưởng - mảng object (đồng dạng prizes, dùng cho tab Giải thưởng của admin) */
    estimatedPrizePool: { type: Number, min: 0, default: null },
    awards: {
      type: [
        {
          rank: { type: String, trim: true, default: '' },
          quantity: { type: Number, min: 1, default: 1 },
          cashAmount: { type: Number, min: 0, default: 0 },
          perk: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    /** Giải thưởng (giữ lại cho tương thích) */
    prizes: {
      type: [
        {
          rank: { type: String, trim: true, default: '' },
          name: { type: String, trim: true, default: '' },
          cashAmount: { type: Number, min: 0, default: 0 },
          description: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
    },
    /** Trạng thái vòng đời */
    status: {
      type: String,
      enum: ['DRAFT', 'UPCOMING', 'OPEN', 'JUDGING', 'COMPLETED', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    /** Cấp thi đua */
    level: {
      type: String,
      enum: ['FACULTY', 'UNIVERSITY', 'NATIONAL'],
      default: 'UNIVERSITY',
      index: true,
    },
    /** Thời gian mở đăng ký */
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    location: { type: String, trim: true, default: '' },
    registrationOpenAt: { type: Date, default: null, index: true },
    /** Thời gian đóng đăng ký */
    registrationCloseAt: { type: Date, default: null, index: true },
    /** Thời gian mở bình chọn */
    votingOpenAt: { type: Date, default: null, index: true },
    /** Thời gian đóng bình chọn */
    votingCloseAt: { type: Date, default: null, index: true },
    /** Thời gian công bố kết quả */
    resultAnnouncedAt: { type: Date, default: null, index: true },
    /** Danh sách khoa tham gia */
    participatingFaculties: { type: [String], default: [], index: true },
    /** Có công khai trên trang chủ hay không */
    isPublic: { type: Boolean, default: true, index: true },
    /** Banner URL */
    bannerUrl: { type: String, trim: true, default: '' },
    /** Người tạo */
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    /** Người cập nhật cuối */
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  {
    timestamps: true,
    collection: 'competitions',
    toJSON: {
      virtuals: true,
      transform: (_doc, returnedObject) => {
        delete returnedObject.__v;
        return returnedObject;
      },
    },
  },
);

/** Index tìm kiếm nhanh */
competitionSchema.index({ status: 1, isPublic: 1, createdAt: -1 });
competitionSchema.index({ season: 1, status: 1 });

module.exports = mongoose.model('Competition', competitionSchema);