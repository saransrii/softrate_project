const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const { seedDatabase } = require('../src/scripts/seed');
const { publishDueScheduledPosts } = require('../src/services/schedulerService');
const Post = require('../src/models/Post');
const Category = require('../src/models/Category');
const Author = require('../src/models/Author');

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/softrate_tech_blog_test';

test.before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await seedDatabase({ disconnectOnEnd: false });
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('GET /api/v1/health returns ok', async () => {
  const res = await request(app).get('/api/v1/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('GET /api/v1/categories returns all 7 seeded categories with counts', async () => {
  const res = await request(app).get('/api/v1/categories');
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 7);
  const names = res.body.items.map((c) => c.name);
  assert.ok(names.includes('Software Development'));
  assert.ok(names.includes('Artificial Intelligence & Machine Learning'));
  assert.ok(names.includes('Web and Mobile App Development'));
  assert.ok(names.includes('Technology & Innovation'));
  assert.ok(names.includes('Cybersecurity'));
  assert.ok(names.includes('Cloud Computing'));
  assert.ok(names.includes('Industry Insights'));
});

test('Public posts endpoint excludes drafts and supports category + search + pagination', async () => {
  const allRes = await request(app).get('/api/v1/posts?limit=20');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.body.items.length, 8);
  assert.ok(allRes.body.items.every((p) => p.status === 'published'));

  const draftRes = await request(app).get('/api/v1/posts/upcoming-webassembly-server-side-edge-runtimes');
  assert.equal(draftRes.status, 404);

  const catRes = await request(app).get('/api/v1/posts?category=cybersecurity');
  assert.equal(catRes.status, 200);
  assert.equal(catRes.body.items.length, 1);

  const searchRes = await request(app).get('/api/v1/posts?search=Kubernetes');
  assert.equal(searchRes.status, 200);
  assert.ok(searchRes.body.items.length >= 1);
});

test('GET /api/v1/posts/:slug returns article, prev/next, related posts, and increments views', async () => {
  const slug = 'production-rag-architectures-hybrid-search-reranking';
  const before = await Post.findOne({ slug }).lean();
  const res = await request(app).get(`/api/v1/posts/${slug}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.post.slug, slug);
  assert.ok(res.body.previousPost);
  assert.ok(res.body.nextPost);
  assert.ok(Array.isArray(res.body.relatedPosts));
  assert.equal(res.body.relatedPosts.length, 3);
  assert.equal(res.body.post.viewCount, before.viewCount + 1);
});

test('SEO endpoints (/sitemap.xml and /robots.txt) and Open Graph injection work', async () => {
  const sitemap = await request(app).get('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers['content-type'], /xml/);
  assert.match(sitemap.text, /designing-resilient-event-driven-microservices/);
  assert.doesNotMatch(sitemap.text, /upcoming-webassembly-server-side-edge-runtimes/);

  const robots = await request(app).get('/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.text, /Disallow: \/admin/);
  assert.match(robots.text, /Sitemap:/);

  const ogHtml = await request(app).get('/blog/zero-trust-security-blueprint-saas-teams');
  assert.equal(ogHtml.status, 200);
  assert.match(ogHtml.text, /og:type" content="article"/);
  assert.match(ogHtml.text, /Zero-Trust Security Blueprint/);
});

test('Admin JWT Auth, XSS Sanitization, CRUD, and Scheduled Publishing flow', async () => {
  // Unauthenticated blocked
  const unauth = await request(app).get('/api/v1/admin/posts');
  assert.equal(unauth.status, 401);

  // Login
  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: env.adminEmail, password: env.adminPassword });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.accessToken);
  const token = loginRes.body.accessToken;

  const [category, author] = await Promise.all([Category.findOne(), Author.findOne()]);

  // Create scheduled post with script injection attempt
  const pastSchedule = new Date(Date.now() - 60_000).toISOString();
  const createRes = await request(app)
    .post('/api/v1/admin/posts')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Automated Security Hardening Test Article',
      excerpt: 'Testing HTML sanitization and scheduled publishing.',
      content: '<h2>Hardening</h2><p>Safe text</p><script>alert("xss")</script>',
      category: category._id,
      author: author._id,
      status: 'scheduled',
      scheduledAt: pastSchedule,
      seo: { metaTitle: 'Hardening SEO', metaDescription: 'Safe SEO description' }
    });

  assert.equal(createRes.status, 201);
  const createdId = createRes.body.post._id;
  assert.doesNotMatch(createRes.body.post.content, /<script>/);

  // Run scheduled job
  const publishedCount = await publishDueScheduledPosts();
  assert.equal(publishedCount, 1);

  const publicCheck = await request(app).get(`/api/v1/posts/${createRes.body.post.slug}`);
  assert.equal(publicCheck.status, 200);
  assert.equal(publicCheck.body.post.status, 'published');

  // Cleanup created post
  const delRes = await request(app)
    .delete(`/api/v1/admin/posts/${createdId}`)
    .set('Authorization', `Bearer ${token}`);
  assert.equal(delRes.status, 200);
});
