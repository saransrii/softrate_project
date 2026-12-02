const cron = require('node-cron');
const { publishDueScheduledPosts } = require('../services/schedulerService');

let scheduledTask = null;

function startScheduledPostJob() {
  if (scheduledTask) return scheduledTask;

  scheduledTask = cron.schedule('* * * * *', async () => {
    try {
      const count = await publishDueScheduledPosts();
      if (count > 0) {
        console.log(`[Scheduler] Published ${count} scheduled post(s).`);
      }
    } catch (err) {
      console.error('[Scheduler] Failed to publish scheduled posts:', err.message);
    }
  });

  return scheduledTask;
}

function stopScheduledPostJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}

module.exports = {
  startScheduledPostJob,
  stopScheduledPostJob
};
