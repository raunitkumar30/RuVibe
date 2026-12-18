const { CURATED_DEFS } = require("./engagementRanking.service");
const { syncAllCuratedPlaylists, triggerStaleRefresh, getSyncLogs } = require("./catalogSync.service");
const { runScheduledCheck, startCuratedScheduler, stopCuratedScheduler } = require("../schedulers/catalogSync.scheduler");
const { acquireSyncLock, releaseSyncLock } = require("./distributedLock.service");
const { pickBestMatch } = require("../utils/deduplicator");
const { classifyTrackMetadata } = require("../utils/metadataClassifier");

module.exports = {
  CURATED_DEFS,
  syncAllCuratedPlaylists,
  triggerStaleRefresh,
  runScheduledCheck,
  startCuratedScheduler,
  stopCuratedScheduler,
  getSyncLogs,
  acquireSyncLock,
  releaseSyncLock,
  pickBestMatch,
  classifyTrackMetadata,
};
