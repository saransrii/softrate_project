const app = require('./src/app');
const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/db');
const { startScheduledPostJob } = require('./src/jobs/publishScheduledJob');
const { publishDueScheduledPosts } = require('./src/services/schedulerService');
const User = require('./src/models/User');
const Category = require('./src/models/Category');
const { seedDatabase } = require('./src/scripts/seed');

async function startServer() {
  try {
    await connectDatabase();
    console.log('[DB] Connected to MongoDB.');

    // Auto-seed initial admin, 7 categories, authors, and sample posts if DB is empty
    const [userCount, categoryCount] = await Promise.all([
      User.countDocuments(),
      Category.countDocuments()
    ]);
    if (userCount === 0 || categoryCount === 0) {
      await seedDatabase({ disconnectOnEnd: false });
    }

    // Run once on startup in case posts became due while offline
    await publishDueScheduledPosts();
    startScheduledPostJob();

    app.listen(env.port, () => {
      console.log(`[Server] Running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[Server] Startup failure:', err);
    process.exit(1);
  }
}

startServer();
