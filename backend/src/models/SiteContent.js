const mongoose = require('mongoose');

const SITE_CONTENT_KEYS = [
  'home',
  'footer',
  'rules',
  'about',
  'support',
  'criteria_notes',
  'contact_info',
];

const siteContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: SITE_CONTENT_KEYS,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: '',
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
    },
    sections: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'site_contents',
    versionKey: false,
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

module.exports = mongoose.model('SiteContent', siteContentSchema);
module.exports.SITE_CONTENT_KEYS = SITE_CONTENT_KEYS;