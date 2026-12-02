const Post = require('../models/Post');
const Category = require('../models/Category');
const Author = require('../models/Author');
const { POST_STATUS } = require('../constants');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeArticleHtml, computeReadingTime } = require('../utils/content');
const { generateUniqueSlug } = require('../services/slugService');

function resolveStatusDates(status, scheduledAt, existingPublishedAt = null) {
  const now = new Date();
  if (status === POST_STATUS.PUBLISHED) {
    return {
      publishedAt: existingPublishedAt || now,
      scheduledAt: null
    };
  }
  if (status === POST_STATUS.SCHEDULED) {
    if (!scheduledAt) {
      throw new ApiError(400, 'scheduledAt date and time is required for scheduled posts.');
    }
    const parsed = new Date(scheduledAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new ApiError(400, 'Invalid scheduledAt date.');
    }
    return {
      publishedAt: null,
      scheduledAt: parsed
    };
  }
  return {
    publishedAt: null,
    scheduledAt: null
  };
}

const listAdminPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  const { status, search, category } = req.query;

  const filter = {};
  if (status && status !== 'all' && Object.values(POST_STATUS).includes(status)) {
    filter.status = status;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { excerpt: regex }, { slug: regex }];
  }

  const [items, totalItems] = await Promise.all([
    Post.find(filter)
      .select('-content')
      .populate('author', 'name slug avatarUrl')
      .populate('category', 'name slug accentColor')
      .populate('tags', 'name slug')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    items,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit)
    }
  });
});

const getAdminPostById = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate('author', 'name slug')
    .populate('category', 'name slug')
    .populate('tags', 'name slug')
    .lean();

  if (!post) {
    throw new ApiError(404, 'Post not found.');
  }

  res.status(200).json({ success: true, post });
});

const createPost = asyncHandler(async (req, res) => {
  const {
    title,
    slug,
    excerpt,
    content,
    featuredImage,
    author,
    category,
    tags = [],
    status = POST_STATUS.DRAFT,
    scheduledAt,
    isFeatured = false,
    featuredOrder = 0,
    seo = {}
  } = req.body || {};

  if (!title || !excerpt || !content || !author || !category) {
    throw new ApiError(400, 'Title, excerpt, content, author, and category are required.');
  }

  const [categoryExists, authorExists] = await Promise.all([
    Category.exists({ _id: category }),
    Author.exists({ _id: author })
  ]);
  if (!categoryExists) throw new ApiError(400, 'Selected category does not exist.');
  if (!authorExists) throw new ApiError(400, 'Selected author does not exist.');

  if (!Object.values(POST_STATUS).includes(status)) {
    throw new ApiError(400, 'Invalid post status.');
  }

  const cleanContent = sanitizeArticleHtml(content);
  const uniqueSlug = await generateUniqueSlug(Post, slug || title);
  const { publishedAt, scheduledAt: validScheduledAt } = resolveStatusDates(status, scheduledAt);

  const post = await Post.create({
    title: String(title).trim(),
    slug: uniqueSlug,
    excerpt: String(excerpt).trim(),
    content: cleanContent,
    featuredImage: {
      url: featuredImage?.url || '',
      alt: featuredImage?.alt || title,
      caption: featuredImage?.caption || ''
    },
    author,
    category,
    tags: Array.isArray(tags) ? tags : [],
    status,
    publishedAt,
    scheduledAt: validScheduledAt,
    isFeatured: Boolean(isFeatured),
    featuredOrder: Number(featuredOrder) || 0,
    readingTimeMinutes: computeReadingTime(cleanContent),
    seo: {
      metaTitle: seo?.metaTitle || '',
      metaDescription: seo?.metaDescription || '',
      ogImage: seo?.ogImage || ''
    },
    createdBy: req.user._id,
    updatedBy: req.user._id
  });

  const populated = await Post.findById(post._id)
    .populate('author', 'name slug')
    .populate('category', 'name slug accentColor')
    .populate('tags', 'name slug');

  res.status(201).json({ success: true, post: populated });
});

const updatePost = asyncHandler(async (req, res) => {
  const existing = await Post.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Post not found.');
  }

  const {
    title,
    slug,
    excerpt,
    content,
    featuredImage,
    author,
    category,
    tags,
    status,
    scheduledAt,
    isFeatured,
    featuredOrder,
    seo
  } = req.body || {};

  if (category) {
    const exists = await Category.exists({ _id: category });
    if (!exists) throw new ApiError(400, 'Selected category does not exist.');
    existing.category = category;
  }
  if (author) {
    const exists = await Author.exists({ _id: author });
    if (!exists) throw new ApiError(400, 'Selected author does not exist.');
    existing.author = author;
  }

  if (title !== undefined) existing.title = String(title).trim();
  if (excerpt !== undefined) existing.excerpt = String(excerpt).trim();

  if (slug !== undefined && String(slug).trim()) {
    existing.slug = await generateUniqueSlug(Post, slug, existing._id);
  } else if (title !== undefined && !existing.slug) {
    existing.slug = await generateUniqueSlug(Post, title, existing._id);
  }

  if (content !== undefined) {
    const cleanContent = sanitizeArticleHtml(content);
    existing.content = cleanContent;
    existing.readingTimeMinutes = computeReadingTime(cleanContent);
  }

  if (featuredImage !== undefined) {
    existing.featuredImage = {
      url: featuredImage?.url || '',
      alt: featuredImage?.alt || existing.title,
      caption: featuredImage?.caption || ''
    };
  }

  if (Array.isArray(tags)) {
    existing.tags = tags;
  }

  if (isFeatured !== undefined) existing.isFeatured = Boolean(isFeatured);
  if (featuredOrder !== undefined) existing.featuredOrder = Number(featuredOrder) || 0;

  if (seo !== undefined) {
    existing.seo = {
      metaTitle: seo?.metaTitle || '',
      metaDescription: seo?.metaDescription || '',
      ogImage: seo?.ogImage || ''
    };
  }

  if (status !== undefined) {
    if (!Object.values(POST_STATUS).includes(status)) {
      throw new ApiError(400, 'Invalid post status.');
    }
    const dates = resolveStatusDates(status, scheduledAt || existing.scheduledAt, existing.publishedAt);
    existing.status = status;
    existing.publishedAt = dates.publishedAt;
    existing.scheduledAt = dates.scheduledAt;
  }

  existing.updatedBy = req.user._id;
  await existing.save();

  const populated = await Post.findById(existing._id)
    .populate('author', 'name slug')
    .populate('category', 'name slug accentColor')
    .populate('tags', 'name slug');

  res.status(200).json({ success: true, post: populated });
});

const updatePostStatus = asyncHandler(async (req, res) => {
  const { status, scheduledAt } = req.body || {};
  if (!Object.values(POST_STATUS).includes(status)) {
    throw new ApiError(400, 'Invalid status value.');
  }

  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  const dates = resolveStatusDates(status, scheduledAt, post.publishedAt);
  post.status = status;
  post.publishedAt = dates.publishedAt;
  post.scheduledAt = dates.scheduledAt;
  post.updatedBy = req.user._id;
  await post.save();

  res.status(200).json({ success: true, post });
});

const toggleFeatured = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  post.isFeatured = req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : !post.isFeatured;
  if (req.body?.featuredOrder !== undefined) {
    post.featuredOrder = Number(req.body.featuredOrder) || 0;
  }
  post.updatedBy = req.user._id;
  await post.save();

  res.status(200).json({ success: true, post });
});

const deletePost = asyncHandler(async (req, res) => {
  const deleted = await Post.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Post not found.');

  res.status(200).json({ success: true, message: 'Post deleted successfully.' });
});

module.exports = {
  listAdminPosts,
  getAdminPostById,
  createPost,
  updatePost,
  updatePostStatus,
  toggleFeatured,
  deletePost
};
