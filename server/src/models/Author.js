const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    jobTitle: {
      type: String,
      trim: true,
      default: 'Technology Contributor',
      maxlength: 120
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: ''
    },
    socialLinks: {
      linkedin: { type: String, trim: true, default: '' },
      twitter: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Author', authorSchema);
