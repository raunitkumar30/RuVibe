const playlistModel = require("../models/playlist.model");
const { triggerStaleRefresh } = require("../services/catalogSync.service");

const SCHEDULER_CHECK_MS = 6 * 60 * 60 * 1000; // Check every 6 hours if 48h window elapsed
let schedulerTimer = null;

async function runScheduledCheck() {
  try {
    const playlists = await playlistModel
      .find({ isSystem: true, source: { $ne: "manual" } })
      .select("slug source lastSyncedAt nextSyncAt");
    triggerStaleRefresh(playlists);
  } catch (err) {
    console.warn("Curated scheduler check error:", err.message);
  }
}

function startCuratedScheduler(intervalMs = SCHEDULER_CHECK_MS) {
  if (schedulerTimer) return schedulerTimer;
  schedulerTimer = setInterval(runScheduledCheck, intervalMs);
  if (typeof schedulerTimer.unref === "function") {
    schedulerTimer.unref();
  }
  return schedulerTimer;
}

function stopCuratedScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}

module.exports = {
  SCHEDULER_CHECK_MS,
  runScheduledCheck,
  startCuratedScheduler,
  stopCuratedScheduler,
};
