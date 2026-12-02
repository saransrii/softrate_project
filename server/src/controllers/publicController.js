const Post = require('../models/Post');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const Author = require('../models/Author');
const { POST_STATUS } = require('../constants');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function publishedFilter() {
  return {
    status: POST_STATUS.PUBLISHED,
    publishedAt: { $lte: new Date() }
  };
}

const getPublishedPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 9));
  const skip = (page - 1) * limit;
  const { category, tag, search, featured, sort = 'latest', author } = req.query;

  const filter = publishedFilter();

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (category && category !== 'all') {
    const catDoc = await Category.findOne({ slug: String(category).toLowerCase(), isActive: true }).select('_id');
    if (!catDoc) {
      return res.status(200).json({
        success: true,
        items: [],
        pagination: { page, limit, totalItems: 0, totalPages: 0, hasMore: false }
      });
    }
    filter.category = catDoc._id;
  }

  if (tag) {
    const tagDoc = await Tag.findOne({ slug: String(tag).toLowerCase() }).select('_id');
    if (!tagDoc) {
      return res.status(200).json({
        success: true,
        items: [],
        pagination: { page, limit, totalItems: 0, totalPages: 0, hasMore: false }
      });
    }
    filter.tags = tagDoc._id;
  }

  if (author) {
    const authorDoc = await Author.findOne({ slug: String(author).toLowerCase(), isActive: true }).select('_id');
    if (!authorDoc) {
      return res.status(200).json({
        success: true,
        items: [],
        pagination: { page, limit, totalItems: 0, totalPages: 0, hasMore: false }
      });
    }
    filter.author = authorDoc._id;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ title: regex }, { excerpt: regex }, { content: regex }];
  }

  let sortObj = { publishedAt: -1 };
  if (featured === 'true') {
    sortObj = { featuredOrder: 1, publishedAt: -1 };
  } else if (sort === 'trending') {
    sortObj = { viewCount: -1, publishedAt: -1 };
  }

  const [items, totalItems] = await Promise.all([
    Post.find(filter)
      .select('-content')
      .populate('author', 'name slug jobTitle avatarUrl')
      .populate('category', 'name slug accentColor')
      .populate('tags', 'name slug')
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalItems / limit);

  return res.status(200).json({
    success: true,
    items,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasMore: page < totalPages
    }
  });
});

const getTrendingPosts = asyncHandler(async (req, res) => {
  const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 5));

  const items = await Post.find(publishedFilter())
    .select('title slug excerpt featuredImage publishedAt readingTimeMinutes viewCount category author')
    .populate('category', 'name slug accentColor')
    .populate('author', 'name slug avatarUrl')
    .sort({ viewCount: -1, publishedAt: -1 })
    .limit(limit)
    .lean();

  res.status(200).json({ success: true, items });
});

const getPostBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase().trim();

  const post = await Post.findOneAndUpdate(
    { slug, ...publishedFilter() },
    { $inc: { viewCount: 1 } },
    { new: true }
  )
    .populate('author', 'name slug jobTitle bio avatarUrl socialLinks')
    .populate('category', 'name slug description accentColor')
    .populate('tags', 'name slug')
    .lean();

  if (!post) {
    throw new ApiError(404, 'Article not found.');
  }

  const basePublished = publishedFilter();

  const [previousPost, nextPost, relatedSameCategory] = await Promise.all([
    Post.findOne({
      ...basePublished,
      publishedAt: { $lt: post.publishedAt }
    })
      .select('title slug featuredImage publishedAt readingTimeMinutes category')
      .populate('category', 'name slug accentColor')
      .sort({ publishedAt: -1 })
      .lean(),
    Post.findOne({
      ...basePublished,
      publishedAt: { $gt: post.publishedAt }
    })
      .select('title slug featuredImage publishedAt readingTimeMinutes category')
      .populate('category', 'name slug accentColor')
      .sort({ publishedAt: 1 })
      .lean(),
    Post.find({
      ...basePublished,
      _id: { $ne: post._id },
      $or: [
        { category: post.category?._id },
        ...(post.tags?.length ? [{ tags: { $in: post.tags.map((t) => t._id) } }] : [])
      ]
    })
      .select('title slug excerpt featuredImage publishedAt readingTimeMinutes category author')
      .populate('category', 'name slug accentColor')
      .populate('author', 'name slug avatarUrl')
      .sort({ publishedAt: -1 })
      .limit(3)
      .lean()
  ]);

  let relatedPosts = relatedSameCategory;
  if (relatedPosts.length < 3) {
    const excludeIds = [post._id, ...relatedPosts.map((p) => p._id)];
    const fallbackPosts = await Post.find({
      ...basePublished,
      _id: { $nin: excludeIds }
    })
      .select('title slug excerpt featuredImage publishedAt readingTimeMinutes category author')
      .populate('category', 'name slug accentColor')
      .populate('author', 'name slug avatarUrl')
      .sort({ publishedAt: -1 })
      .limit(3 - relatedPosts.length)
      .lean();
    relatedPosts = [...relatedPosts, ...fallbackPosts];
  }

  res.status(200).json({
    success: true,
    post,
    previousPost: previousPost || null,
    nextPost: nextPost || null,
    relatedPosts
  });
});

const getCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    Post.aggregate([
      { $match: publishedFilter() },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ])
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const items = categories.map((cat) => ({
    ...cat,
    postCount: countMap.get(String(cat._id)) || 0
  }));

  res.status(200).json({ success: true, items });
});

const getTags = asyncHandler(async (_req, res) => {
  const tags = await Tag.find().sort({ name: 1 }).lean();
  res.status(200).json({ success: true, items: tags });
});

const getAuthorBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase().trim();
  const author = await Author.findOne({ slug, isActive: true }).lean();
  if (!author) {
    throw new ApiError(404, 'Author not found.');
  }
  const posts = await Post.find({ ...publishedFilter(), author: author._id })
    .select('-content')
    .populate('category', 'name slug accentColor')
    .populate('author', 'name slug avatarUrl jobTitle')
    .sort({ publishedAt: -1 })
    .lean();

  res.status(200).json({ success: true, author, posts });
});

module.exports = {
  getPublishedPosts,
  getTrendingPosts,
  getPostBySlug,
  getCategories,
  getTags,
  getAuthorBySlug
};
