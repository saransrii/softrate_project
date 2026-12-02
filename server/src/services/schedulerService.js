const Post = require('../models/Post');
const { POST_STATUS } = require('../constants');

async function publishDueScheduledPosts() {
  const now = new Date();
  const duePosts = await Post.find({
    status: POST_STATUS.SCHEDULED,
    scheduledAt: { $lte: now }
  }).select('_id scheduledAt');

  if (!duePosts.length) {
    return 0;
  }

  let updatedCount = 0;
  for (const post of duePosts) {
    const result = await Post.updateOne(
      { _id: post._id, status: POST_STATUS.SCHEDULED },
      {
        $set: {
          status: POST_STATUS.PUBLISHED,
          publishedAt: post.scheduledAt || now
        }
      }
    );
    if (result.modifiedCount > 0) {
      updatedCount += 1;
    }
  }
  return updatedCount;
}

module.exports = { publishDueScheduledPosts };
