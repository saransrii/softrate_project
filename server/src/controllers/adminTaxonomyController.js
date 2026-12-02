const fs = require('fs');
const path = require('path');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const Author = require('../models/Author');
const Post = require('../models/Post');
const Media = require('../models/Media');
const { POST_STATUS } = require('../constants');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateUniqueSlug } = require('../services/slugService');
const { UPLOADS_DIR } = require('../middleware/upload');

// Dashboard Overview Stats
const getDashboardStats = asyncHandler(async (_req, res) => {
  const [totalPosts, publishedCount, draftCount, scheduledCount, categoriesCount, authorsCount, viewsAgg] =
    await Promise.all([
      Post.countDocuments(),
      Post.countDocuments({ status: POST_STATUS.PUBLISHED }),
      Post.countDocuments({ status: POST_STATUS.DRAFT }),
      Post.countDocuments({ status: POST_STATUS.SCHEDULED }),
      Category.countDocuments({ isActive: true }),
      Author.countDocuments({ isActive: true }),
      Post.aggregate([{ $group: { _id: null, totalViews: { $sum: '$viewCount' } } }])
    ]);

  res.status(200).json({
    success: true,
    stats: {
      totalPosts,
      publishedCount,
      draftCount,
      scheduledCount,
      categoriesCount,
      authorsCount,
      totalViews: viewsAgg[0]?.totalViews || 0
    }
  });
});

// Categories CRUD
const listCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ displayOrder: 1, name: 1 }).lean(),
    Post.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  const items = categories.map((c) => ({ ...c, postCount: map.get(String(c._id)) || 0 }));
  res.status(200).json({ success: true, items });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description = '', accentColor = '#0067FF', displayOrder = 0, isActive = true } = req.body || {};
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Category name is required.');
  }
  const uniqueSlug = await generateUniqueSlug(Category, slug || name);
  const category = await Category.create({
    name: String(name).trim(),
    slug: uniqueSlug,
    description: String(description).trim(),
    accentColor,
    displayOrder: Number(displayOrder) || 0,
    isActive: Boolean(isActive)
  });
  res.status(201).json({ success: true, category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.');

  const { name, slug, description, accentColor, displayOrder, isActive } = req.body || {};
  if (name !== undefined) category.name = String(name).trim();
  if (slug !== undefined && String(slug).trim()) {
    category.slug = await generateUniqueSlug(Category, slug, category._id);
  }
  if (description !== undefined) category.description = String(description).trim();
  if (accentColor !== undefined) category.accentColor = accentColor;
  if (displayOrder !== undefined) category.displayOrder = Number(displayOrder) || 0;
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();
  res.status(200).json({ success: true, category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const inUse = await Post.exists({ category: req.params.id });
  if (inUse) {
    throw new ApiError(409, 'Cannot delete category because existing posts belong to it.');
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Category not found.');
  res.status(200).json({ success: true, message: 'Category deleted.' });
});

// Tags CRUD
const listTags = asyncHandler(async (_req, res) => {
  const items = await Tag.find().sort({ name: 1 }).lean();
  res.status(200).json({ success: true, items });
});

const createTag = asyncHandler(async (req, res) => {
  const { name, slug } = req.body || {};
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Tag name is required.');
  }
  const uniqueSlug = await generateUniqueSlug(Tag, slug || name);
  const tag = await Tag.create({
    name: String(name).trim(),
    slug: uniqueSlug
  });
  res.status(201).json({ success: true, tag });
});

const deleteTag = asyncHandler(async (req, res) => {
  const deleted = await Tag.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Tag not found.');
  await Post.updateMany({ tags: req.params.id }, { $pull: { tags: req.params.id } });
  res.status(200).json({ success: true, message: 'Tag deleted.' });
});

// Authors CRUD
const listAuthors = asyncHandler(async (_req, res) => {
  const [authors, counts] = await Promise.all([
    Author.find().sort({ name: 1 }).lean(),
    Post.aggregate([{ $group: { _id: '$author', count: { $sum: 1 } } }])
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  const items = authors.map((a) => ({ ...a, postCount: map.get(String(a._id)) || 0 }));
  res.status(200).json({ success: true, items });
});

const createAuthor = asyncHandler(async (req, res) => {
  const { name, slug, jobTitle, bio, avatarUrl, socialLinks, isActive = true } = req.body || {};
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Author name is required.');
  }
  const uniqueSlug = await generateUniqueSlug(Author, slug || name);
  const author = await Author.create({
    name: String(name).trim(),
    slug: uniqueSlug,
    jobTitle: jobTitle || 'Technology Contributor',
    bio: bio || '',
    avatarUrl: avatarUrl || '',
    socialLinks: socialLinks || {},
    isActive: Boolean(isActive)
  });
  res.status(201).json({ success: true, author });
});

const updateAuthor = asyncHandler(async (req, res) => {
  const author = await Author.findById(req.params.id);
  if (!author) throw new ApiError(404, 'Author not found.');

  const { name, slug, jobTitle, bio, avatarUrl, socialLinks, isActive } = req.body || {};
  if (name !== undefined) author.name = String(name).trim();
  if (slug !== undefined && String(slug).trim()) {
    author.slug = await generateUniqueSlug(Author, slug, author._id);
  }
  if (jobTitle !== undefined) author.jobTitle = jobTitle;
  if (bio !== undefined) author.bio = bio;
  if (avatarUrl !== undefined) author.avatarUrl = avatarUrl;
  if (socialLinks !== undefined) author.socialLinks = { ...author.socialLinks, ...socialLinks };
  if (isActive !== undefined) author.isActive = Boolean(isActive);

  await author.save();
  res.status(200).json({ success: true, author });
});

const deleteAuthor = asyncHandler(async (req, res) => {
  const inUse = await Post.exists({ author: req.params.id });
  if (inUse) {
    throw new ApiError(409, 'Cannot delete author because existing posts are attributed to them.');
  }
  const deleted = await Author.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Author not found.');
  res.status(200).json({ success: true, message: 'Author deleted.' });
});

// Media Upload & Gallery
const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Image file is required.');
  }

  const fileUrl = req.file.buffer
    ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
    : `/uploads/${req.file.filename}`;

  const media = await Media.create({
    url: fileUrl,
    filename: req.file.filename || `${Date.now()}-${req.file.originalname}`,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    altText: req.body?.altText || req.file.originalname,
    uploadedBy: req.user._id
  });

  res.status(201).json({ success: true, media });
});

const listMedia = asyncHandler(async (_req, res) => {
  const items = await Media.find().sort({ createdAt: -1 }).limit(60).lean();
  res.status(200).json({ success: true, items });
});

const deleteMedia = asyncHandler(async (req, res) => {
  const media = await Media.findByIdAndDelete(req.params.id);
  if (!media) throw new ApiError(404, 'Media asset not found.');

  const filePath = path.join(UPLOADS_DIR, media.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  res.status(200).json({ success: true, message: 'Media deleted.' });
});

module.exports = {
  getDashboardStats,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listTags,
  createTag,
  deleteTag,
  listAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor,
  uploadMedia,
  listMedia,
  deleteMedia
};
