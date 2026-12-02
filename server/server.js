const app = require('./src/app');
const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/db');
const { startScheduledPostJob } = require('./src/jobs/publishScheduledJob');
const { publishDueScheduledPosts } = require('./src/services/schedulerService');

async function startServer() {
  try {
    await connectDatabase();
    console.log('[DB] Connected to MongoDB.');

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
