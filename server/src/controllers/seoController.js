const Post = require('../models/Post');
const Category = require('../models/Category');
const { POST_STATUS } = require('../constants');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const getSitemapXml = asyncHandler(async (req, res) => {
  const baseUrl = (env.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

  const [posts, categories] = await Promise.all([
    Post.find({ status: POST_STATUS.PUBLISHED, publishedAt: { $lte: new Date() } })
      .select('slug updatedAt publishedAt')
      .sort({ publishedAt: -1 })
      .lean(),
    Category.find({ isActive: true }).select('slug updatedAt').lean()
  ]);

  const urls = [
    { loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${baseUrl}/blog`, changefreq: 'daily', priority: '0.9' },
    ...categories.map((cat) => ({
      loc: `${baseUrl}/category/${cat.slug}`,
      lastmod: (cat.updatedAt || new Date()).toISOString(),
      changefreq: 'weekly',
      priority: '0.7'
    })),
    ...posts.map((post) => ({
      loc: `${baseUrl}/blog/${post.slug}`,
      lastmod: (post.updatedAt || post.publishedAt || new Date()).toISOString(),
      changefreq: 'weekly',
      priority: '0.8'
    }))
  ];

  const xmlItems = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    ${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml');
  res.status(200).send(xml);
});

const getRobotsTxt = (req, res) => {
  const baseUrl = (env.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const content = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain');
  res.status(200).send(content);
};

module.exports = {
  getSitemapXml,
  getRobotsTxt
};
