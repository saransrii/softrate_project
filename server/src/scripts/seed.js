const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { connectDatabase } = require('../config/db');
const { INITIAL_CATEGORIES, POST_STATUS, USER_ROLES } = require('../constants');
const { computeReadingTime } = require('../utils/content');
const User = require('../models/User');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const Author = require('../models/Author');
const Post = require('../models/Post');

async function seedDatabase({ disconnectOnEnd = true } = {}) {
  if (mongoose.connection.readyState !== 1) {
    await connectDatabase();
  }

  // 1. Admin user
  const normalizedAdminEmail = String(env.adminEmail).toLowerCase().trim();
  const passwordHash = await bcrypt.hash(String(env.adminPassword), 12);
  let adminUser = await User.findOne({ email: normalizedAdminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Softrate Admin',
      email: normalizedAdminEmail,
      passwordHash,
      role: USER_ROLES.ADMIN
    });
  }

  // 2. Seed all 7 initial categories
  const categoryMap = new Map();
  for (const cat of INITIAL_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, doc);
  }

  // 3. Seed tags
  const seedTags = [
    { name: 'Microservices', slug: 'microservices' },
    { name: 'LLMs', slug: 'llms' },
    { name: 'React', slug: 'react' },
    { name: 'Kubernetes', slug: 'kubernetes' },
    { name: 'Zero Trust', slug: 'zero-trust' },
    { name: 'DevOps', slug: 'devops' },
    { name: 'Edge Computing', slug: 'edge-computing' },
    { name: 'Engineering Leadership', slug: 'engineering-leadership' }
  ];
  const tagMap = new Map();
  for (const t of seedTags) {
    const doc = await Tag.findOneAndUpdate(
      { slug: t.slug },
      { $setOnInsert: t },
      { upsert: true, new: true }
    );
    tagMap.set(t.slug, doc);
  }

  // 4. Seed authors
  const seedAuthors = [
    {
      name: 'Aravind Krishnan',
      slug: 'aravind-krishnan',
      jobTitle: 'Principal Cloud Architect',
      bio: 'Designs resilient multi-region cloud platforms, distributed event pipelines, and developer tooling for enterprise SaaS teams.',
      avatarUrl: '/covers/avatar-aravind.svg',
      socialLinks: {
        linkedin: 'https://linkedin.com',
        github: 'https://github.com',
        twitter: 'https://x.com'
      }
    },
    {
      name: 'Meera Sundaram',
      slug: 'meera-sundaram',
      jobTitle: 'Head of AI Engineering',
      bio: 'Leads applied machine learning, retrieval-augmented generation systems, and production evaluation pipelines.',
      avatarUrl: '/covers/avatar-meera.svg',
      socialLinks: {
        linkedin: 'https://linkedin.com',
        github: 'https://github.com'
      }
    },
    {
      name: 'Vikram Nair',
      slug: 'vikram-nair',
      jobTitle: 'Staff Security Engineer',
      bio: 'Specializes in zero-trust identity architecture, threat modeling, and automated DevSecOps pipelines.',
      avatarUrl: '/covers/avatar-vikram.svg',
      socialLinks: {
        linkedin: 'https://linkedin.com',
        twitter: 'https://x.com'
      }
    }
  ];

  const authorMap = new Map();
  for (const a of seedAuthors) {
    const doc = await Author.findOneAndUpdate(
      { slug: a.slug },
      { $setOnInsert: a },
      { upsert: true, new: true }
    );
    authorMap.set(a.slug, doc);
  }

  // 5. Seed rich initial articles covering all 7 categories
  const existingCount = await Post.countDocuments();
  if (existingCount === 0) {
    const now = Date.now();
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

    const samplePosts = [
      {
        title: 'Designing Resilient Event-Driven Microservices at Enterprise Scale',
        slug: 'designing-resilient-event-driven-microservices',
        excerpt: 'Learn how idempotent consumers, outbox patterns, and dead-letter queues keep distributed SaaS workflows reliable under heavy traffic spikes.',
        categorySlug: 'software-development',
        authorSlug: 'aravind-krishnan',
        tagSlugs: ['microservices', 'devops'],
        cover: '/covers/cover-software.svg',
        isFeatured: true,
        featuredOrder: 1,
        viewCount: 1420,
        publishedAt: daysAgo(1),
        content: `
          <h2>Why Synchronous Chains Break Under Load</h2>
          <p>As enterprise platforms grow from a modular monolith into dozens of specialized services, synchronous HTTP call chains become a hidden availability bottleneck. A single slow downstream dependency can exhaust thread pools across every upstream caller.</p>
          <p>Moving critical cross-domain side effects—such as billing notifications, audit indexing, and analytics sync—to an asynchronous event backbone isolates failures and keeps customer-facing latency predictable.</p>
          <h2>The Transactional Outbox Pattern</h2>
          <p>One of the most common distributed systems bugs occurs when a service commits a database transaction and then crashes before publishing its domain event. The transactional outbox pattern solves this cleanly.</p>
          <h3>How Outbox Relay Works</h3>
          <ul>
            <li>Persist business state changes and an outbox event row inside the same local ACID transaction.</li>
            <li>Run a relay worker or Change Data Capture (CDC) stream to publish pending outbox records to your message broker.</li>
            <li>Mark rows as dispatched only after broker acknowledgment.</li>
          </ul>
          <blockquote>Reliability is not about preventing every failure; it is about making recovery automatic and data loss impossible.</blockquote>
          <h2>Enforcing Consumer Idempotency</h2>
          <p>At-least-once delivery means consumers will eventually receive duplicate messages. Always track processed event IDs in a deduplication table or design state transitions to be naturally idempotent.</p>
          <h3>Dead-Letter Queues and Replay</h3>
          <p>Route poison messages to an isolated Dead-Letter Queue (DLQ) after exponential backoff retries, paired with structured alerting so engineers can inspect payloads and replay them safely once a patch ships.</p>
        `
      },
      {
        title: 'Production RAG Architectures: Hybrid Search, Reranking, and Evaluation',
        slug: 'production-rag-architectures-hybrid-search-reranking',
        excerpt: 'Why naive vector similarity fails on enterprise documentation—and how combining BM25 lexical matching with cross-encoder rerankers transforms accuracy.',
        categorySlug: 'artificial-intelligence-machine-learning',
        authorSlug: 'meera-sundaram',
        tagSlugs: ['llms'],
        cover: '/covers/cover-ai.svg',
        isFeatured: true,
        featuredOrder: 2,
        viewCount: 1890,
        publishedAt: daysAgo(2),
        content: `
          <h2>Moving Beyond Prototype Vector Search</h2>
          <p>Building a Retrieval-Augmented Generation (RAG) demo takes an afternoon, but shipping one that enterprise engineering teams trust every day requires solving retrieval precision, chunk boundaries, and continuous evaluation.</p>
          <h2>Why Hybrid Retrieval Wins</h2>
          <p>Dense embeddings excel at semantic paraphrases, yet they frequently stumble on exact error codes, SKU identifiers, or internal product acronyms. Combining dense vector search with sparse BM25 keyword retrieval using Reciprocal Rank Fusion (RRF) consistently lifts recall.</p>
          <h3>Semantic Chunking Strategies</h3>
          <p>Respect document structure rather than splitting blindly at fixed token counts. Preserve Markdown headings, code snippets, and tables with parent-document context headers so retrieved chunks remain self-contained.</p>
          <h2>Two-Stage Cross-Encoder Reranking</h2>
          <p>Retrieve your top 40 candidate passages quickly with a bi-encoder, then pass them through a lightweight cross-encoder reranker to select the top 5 high-signal passages before prompting the LLM.</p>
          <h2>Automated Faithfulness Metrics</h2>
          <p>Track context precision, groundedness, and citation accuracy in CI/CD before deploying prompt or embedding upgrades.</p>
        `
      },
      {
        title: 'Zero-Trust Security Blueprint for Modern SaaS Engineering Teams',
        slug: 'zero-trust-security-blueprint-saas-teams',
        excerpt: 'Practical steps to replace implicit network trust with short-lived workload identities, mTLS, and fine-grained RBAC across microservices.',
        categorySlug: 'cybersecurity',
        authorSlug: 'vikram-nair',
        tagSlugs: ['zero-trust', 'devops'],
        cover: '/covers/cover-security.svg',
        isFeatured: true,
        featuredOrder: 3,
        viewCount: 1640,
        publishedAt: daysAgo(3),
        content: `
          <h2>The End of Perimeter-Only Security</h2>
          <p>Cloud-native architectures span multiple regions, third-party APIs, and remote engineering laptops. A static VPN perimeter can no longer protect internal APIs once an attacker compromises a single endpoint.</p>
          <h2>Core Pillars of Zero Trust</h2>
          <ul>
            <li><strong>Verify Explicitly:</strong> Authenticate and authorize every request using identity, device posture, and context.</li>
            <li><strong>Least Privilege Access:</strong> Grant time-bound, scoped permissions instead of standing wildcard roles.</li>
            <li><strong>Assume Breach:</strong> Segment workloads with mutual TLS and inspect east-west traffic anomalies.</li>
          </ul>
          <h3>Short-Lived Credentials Over Static Keys</h3>
          <p>Eliminate long-lived API secrets in environment files wherever possible. Adopt OIDC workload federation for CI/CD pipelines and automated secret rotation for database credentials.</p>
          <h2>Continuous Threat Modeling</h2>
          <p>Embed lightweight security design reviews into sprint planning so authentication boundaries and input validation are designed upfront rather than patched after audit findings.</p>
        `
      },
      {
        title: 'Optimizing React Core Web Vitals for Content-Heavy Web Applications',
        slug: 'optimizing-react-core-web-vitals',
        excerpt: 'Practical techniques to slash Largest Contentful Paint, eliminate layout shifts, and trim bundle bloat in modern React frontends.',
        categorySlug: 'web-and-mobile-app-development',
        authorSlug: 'aravind-krishnan',
        tagSlugs: ['react'],
        cover: '/covers/cover-web.svg',
        isFeatured: false,
        viewCount: 980,
        publishedAt: daysAgo(4),
        content: `
          <h2>Why Performance Directly Impacts Engagement</h2>
          <p>Every 100 milliseconds of added rendering latency measurably reduces reader retention and search visibility. Corporate web applications must feel instant across mid-tier mobile devices as well as high-end desktops.</p>
          <h2>Eliminating Cumulative Layout Shift (CLS)</h2>
          <p>Always reserve explicit aspect-ratio containers for article thumbnails, avatars, and embedded media before network images finish decoding.</p>
          <h3>Route-Level Code Splitting</h3>
          <p>Split heavy admin rich-text editors and analytics charts out of your public reader bundle using dynamic imports so visitors download only what they read.</p>
          <h2>Smart Font Loading & Caching</h2>
          <p>Pair font preconnect hints with <code>font-display: swap</code> and immutable asset hashing on your CDN edge.</p>
        `
      },
      {
        title: 'Kubernetes FinOps: Cutting Multi-Cluster Cloud Spend by 38%',
        slug: 'kubernetes-finops-cutting-cloud-spend',
        excerpt: 'Right-sizing node pools, tuning Horizontal Pod Autoscalers, and leveraging Spot capacity safely for stateful and stateless workloads.',
        categorySlug: 'cloud-computing',
        authorSlug: 'aravind-krishnan',
        tagSlugs: ['kubernetes', 'devops'],
        cover: '/covers/cover-cloud.svg',
        isFeatured: false,
        viewCount: 1120,
        publishedAt: daysAgo(5),
        content: `
          <h2>Visibility Before Optimization</h2>
          <p>Over-provisioned CPU and memory requests are the number-one driver of runaway Kubernetes bills. Without namespace cost allocation, product teams have no feedback loop on infrastructure efficiency.</p>
          <h2>Right-Sizing Requests and Limits</h2>
          <p>Audit P95 actual utilization over 14-day windows using Vertical Pod Autoscaler recommendations before locking production resource manifests.</p>
          <h3>Spot Instances Without Downtime</h3>
          <p>Combine Spot node groups for stateless API tiers with Pod Disruption Budgets and graceful termination hooks so node reclamation never drops live user requests.</p>
        `
      },
      {
        title: 'Edge Computing Meets Real-Time Telemetry in Industrial IoT',
        slug: 'edge-computing-real-time-telemetry-iot',
        excerpt: 'How running lightweight inference and stream aggregation at the network edge slashes bandwidth costs and achieves sub-10ms anomaly response.',
        categorySlug: 'technology-and-innovation',
        authorSlug: 'meera-sundaram',
        tagSlugs: ['edge-computing'],
        cover: '/covers/cover-innovation.svg',
        isFeatured: false,
        viewCount: 760,
        publishedAt: daysAgo(6),
        content: `
          <h2>The Bandwidth Bottleneck of Raw Sensor Streams</h2>
          <p>Streaming gigabytes of unfiltered vibration and thermal telemetry to centralized cloud regions introduces both prohibitive egress fees and unacceptable control-loop delays.</p>
          <h2>Filtering & Inference at the Edge</h2>
          <p>Deploy quantized models directly on edge gateways to detect anomalies locally within milliseconds, forwarding only compressed summaries and flagged incidents to the central data lake.</p>
          <h3>Offline-First Synchronization</h3>
          <p>Design local ring buffers that survive intermittent cellular connectivity and synchronize chronologically once uplink returns.</p>
        `
      },
      {
        title: 'Scaling Engineering Culture: From 15 Engineers to 150 Without Losing Velocity',
        slug: 'scaling-engineering-culture-without-losing-velocity',
        excerpt: 'Lessons on autonomous stream-aligned squads, RFC decision records, and platform engineering guardrails for growing tech organizations.',
        categorySlug: 'industry-insights',
        authorSlug: 'vikram-nair',
        tagSlugs: ['engineering-leadership'],
        cover: '/covers/cover-insights.svg',
        isFeatured: false,
        viewCount: 1310,
        publishedAt: daysAgo(7),
        content: `
          <h2>Why Communication Overhead Grows Quadratically</h2>
          <p>In small startups, everyone shares full context around a single table. Past 40 engineers, informal alignment breaks down—resulting in duplicated libraries, conflicting API conventions, and slower releases.</p>
          <h2>Lightweight Architecture Decision Records (ADRs)</h2>
          <p>Replace endless consensus meetings with short written RFCs that document context, trade-offs, and a clear decision owner.</p>
          <h3>Internal Developer Platforms (IDP)</h3>
          <p>Empower product teams with golden-path templates for CI/CD, observability, and security scanning so engineers spend 90% of their energy on customer value rather than boilerplate infrastructure.</p>
        `
      },
      {
        title: 'Mastering Type-Safe API Contracts Across Full-Stack MERN Teams',
        slug: 'mastering-type-safe-api-contracts-mern',
        excerpt: 'Eliminate frontend-backend integration drift using schema validation, shared contract docs, and automated contract tests.',
        categorySlug: 'software-development',
        authorSlug: 'aravind-krishnan',
        tagSlugs: ['react', 'microservices'],
        cover: '/covers/cover-software.svg',
        isFeatured: false,
        viewCount: 640,
        publishedAt: daysAgo(9),
        content: `
          <h2>The Cost of Implicit API Assumptions</h2>
          <p>When backend engineers rename a response field without coordinating with frontend consumers, silent runtime bugs slip past unit tests.</p>
          <h2>Schema-First Validation at the Boundary</h2>
          <p>Validate every incoming request payload strictly at the Express router boundary and pair endpoints with automated integration tests that assert exact response shapes.</p>
        `
      }
    ];

    for (const item of samplePosts) {
      const category = categoryMap.get(item.categorySlug);
      const author = authorMap.get(item.authorSlug);
      const tags = item.tagSlugs.map((s) => tagMap.get(s)?._id).filter(Boolean);

      await Post.create({
        title: item.title,
        slug: item.slug,
        excerpt: item.excerpt,
        content: item.content.trim(),
        featuredImage: {
          url: item.cover,
          alt: item.title,
          caption: ''
        },
        author: author._id,
        category: category._id,
        tags,
        status: POST_STATUS.PUBLISHED,
        publishedAt: item.publishedAt,
        isFeatured: item.isFeatured,
        featuredOrder: item.featuredOrder || 0,
        readingTimeMinutes: computeReadingTime(item.content),
        viewCount: item.viewCount,
        seo: {
          metaTitle: item.title.slice(0, 60),
          metaDescription: item.excerpt.slice(0, 155),
          ogImage: item.cover
        },
        createdBy: adminUser._id,
        updatedBy: adminUser._id
      });
    }

    // Also add 1 draft article so the Admin Dashboard immediately demonstrates draft workflow
    const devCat = categoryMap.get('technology-and-innovation');
    const firstAuthor = authorMap.get('meera-sundaram');
    await Post.create({
      title: 'Upcoming Deep Dive: WebAssembly on Server-Side Edge Runtimes',
      slug: 'upcoming-webassembly-server-side-edge-runtimes',
      excerpt: 'Draft exploration of WASI component models, cold-start elimination, and multi-tenant sandboxing for cloud platforms.',
      content: '<h2>Introduction</h2><p>This draft is ready for editorial review inside the Admin Dashboard before scheduling or publishing.</p>',
      featuredImage: {
        url: '/covers/cover-innovation.svg',
        alt: 'WebAssembly Edge Runtimes',
        caption: ''
      },
      author: firstAuthor._id,
      category: devCat._id,
      tags: [tagMap.get('edge-computing')._id],
      status: POST_STATUS.DRAFT,
      isFeatured: false,
      readingTimeMinutes: 2,
      seo: {
        metaTitle: 'WebAssembly on Server-Side Edge Runtimes',
        metaDescription: 'Draft exploration of WASI component models and cold-start elimination.'
      },
      createdBy: adminUser._id,
      updatedBy: adminUser._id
    });
  }

  console.log('[Seed] Admin, 7 Categories, Authors, Tags, and Sample Posts seeded successfully.');
  if (disconnectOnEnd) {
    process.exit(0);
  }
}

if (require.main === module) {
  seedDatabase({ disconnectOnEnd: true }).catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
