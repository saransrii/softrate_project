const mongoose = require('mongoose');
const { POST_STATUS } = require('../constants');

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    excerpt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 360
    },
    content: {
      type: String,
      required: true
    },
    featuredImage: {
      url: { type: String, trim: true, default: '' },
      alt: { type: String, trim: true, default: '' },
      caption: { type: String, trim: true, default: '' }
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag'
      }
    ],
    status: {
      type: String,
      enum: Object.values(POST_STATUS),
      default: POST_STATUS.DRAFT
    },
    publishedAt: {
      type: Date,
      default: null
    },
    scheduledAt: {
      type: Date,
      default: null
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    featuredOrder: {
      type: Number,
      default: 0
    },
    readingTimeMinutes: {
      type: Number,
      default: 1,
      min: 1
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0
    },
    seo: {
      metaTitle: { type: String, trim: true, default: '', maxlength: 120 },
      metaDescription: { type: String, trim: true, default: '', maxlength: 320 },
      ogImage: { type: String, trim: true, default: '' }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ category: 1, status: 1, publishedAt: -1 });
postSchema.index({ status: 1, isFeatured: 1, featuredOrder: 1, publishedAt: -1 });
postSchema.index({ status: 1, scheduledAt: 1 });
postSchema.index({ status: 1, viewCount: -1, publishedAt: -1 });
postSchema.index(
  { title: 'text', excerpt: 'text', content: 'text' },
  { weights: { title: 10, excerpt: 5, content: 1 } }
);

module.exports = mongoose.model('Post', postSchema);
