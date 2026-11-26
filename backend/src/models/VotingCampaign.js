const mongoose = require('mongoose');

const VOTING_CAMPAIGN_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED'];
const VOTE_TYPES = ['VIDEO', 'POSTER', 'PROJECT'];

const votingCampaignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Tiêu đề chiến dịch bình chọn là bắt buộc'],
      trim: true,
      maxlength: 255,
    },
    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    competitionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Competition',
      default: null,
      index: true,
    },
    projectIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Project',
      default: [],
      index: true,
    },
    // Danh sách dự án bị tạm khóa bình chọn (Admin thao tác)
    lockedProjectIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Project',
      default: [],
    },
    voteType: {
      type: String,
      enum: VOTE_TYPES,
      default: 'PROJECT',
      index: true,
    },
    status: {
      type: String,
      enum: VOTING_CAMPAIGN_STATUSES,
      default: 'DRAFT',
      index: true,
    },
    startAt: {
      type: Date,
      required: [true, 'Thời gian bắt đầu là bắt buộc'],
      index: true,
    },
    endAt: {
      type: Date,
      required: [true, 'Thời gian kết thúc là bắt buộc'],
      index: true,
    },
    maxVotesPerVoter: {
      type: Number,
      default: 1,
      min: 1,
    },
    showRealtimeResults: {
      type: Boolean,
      default: true,
    },
    isPublic: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'voting_campaigns',
    toJSON: {
      virtuals: true,
      transform: (_doc, returnedObject) => {
        delete returnedObject.__v;
        return returnedObject;
      },
    },
  },
);

votingCampaignSchema.index({ status: 1, isPublic: 1, startAt: -1 });
votingCampaignSchema.index({ competitionId: 1, status: 1 });

module.exports = mongoose.model('VotingCampaign', votingCampaignSchema);