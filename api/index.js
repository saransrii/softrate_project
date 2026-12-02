const app = require('../server/src/app');
const { connectDatabase } = require('../server/src/config/db');
const User = require('../server/src/models/User');
const Category = require('../server/src/models/Category');
const { seedDatabase } = require('../server/src/scripts/seed');
const { publishDueScheduledPosts } = require('../server/src/services/schedulerService');

let seedPromise = null;
let lastScheduleCheck = 0;

async function ensureReady() {
  if (!process.env.MONGODB_URI) {
    const err = new Error('MONGODB_URI environment variable is not configured on Vercel.');
    err.statusCode = 500;
    throw err;
  }

  await connectDatabase(process.env.MONGODB_URI);

  if (!seedPromise) {
    seedPromise = (async () => {
      const [userCount, categoryCount] = await Promise.all([
        User.countDocuments(),
        Category.countDocuments()
      ]);
      if (userCount === 0 || categoryCount === 0) {
        await seedDatabase({ disconnectOnEnd: false });
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;

  const now = Date.now();
  if (now - lastScheduleCheck > 60_000) {
    lastScheduleCheck = now;
    publishDueScheduledPosts().catch(() => {});
  }
}

module.exports = async (req, res) => {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Error]', err);
    return res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Server configuration error.'
    });
  }
};
