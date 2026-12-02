const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { UPLOADS_DIR } = require('./middleware/upload');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const seoRoutes = require('./routes/seoRoutes');
const Post = require('./models/Post');
const { POST_STATUS } = require('./constants');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === env.clientUrl || process.env.VERCEL) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Serve uploaded images when running on disk storage
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: env.siteName, timestamp: new Date().toISOString() });
});

// SEO endpoints (/sitemap.xml and /robots.txt)
app.use('/', seoRoutes);

// API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', publicRoutes);

// Serve built React frontend in production with dynamic Open Graph meta injection
const clientDistDir = path.resolve(__dirname, '../../client/dist');
const clientIndexPath = path.join(clientDistDir, 'index.html');

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

if (fs.existsSync(clientDistDir) && fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistDir));

  app.get('/blog/:slug', async (req, res, next) => {
    try {
      const slug = String(req.params.slug || '').toLowerCase().trim();
      const post = await Post.findOne({
        slug,
        status: POST_STATUS.PUBLISHED,
        publishedAt: { $lte: new Date() }
      })
        .populate('author', 'name')
        .populate('category', 'name')
        .lean();

      let html = fs.readFileSync(clientIndexPath, 'utf8');
      if (post) {
        const title = escapeHtmlAttr(post.seo?.metaTitle || `${post.title} | ${env.siteName}`);
        const description = escapeHtmlAttr(post.seo?.metaDescription || post.excerpt);
        const baseUrl = (env.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
        const url = escapeHtmlAttr(`${baseUrl}/blog/${post.slug}`);
        const rawImg = post.seo?.ogImage || post.featuredImage?.url || '';
        const image = escapeHtmlAttr(rawImg.startsWith('http') ? rawImg : rawImg ? `${baseUrl}${rawImg}` : '');

        const ogTags = `
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    ${image ? `<meta property="og:image" content="${image}" />` : ''}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />`;

        html = html
          .replace(/<title>.*?<\/title>/i, `<title>${title}</title>`)
          .replace('</head>', `${ogTags}\n  </head>`);
      }

      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(html);
    } catch (err) {
      return next(err);
    }
  });

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    return res.sendFile(clientIndexPath);
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
