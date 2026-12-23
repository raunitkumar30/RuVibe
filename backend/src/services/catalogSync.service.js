const playlistModel = require("../models/playlist.model");
const { CatalogSyncLog } = require("../models/catalogSync.model");
const { acquireSyncLock, releaseSyncLock } = require("./distributedLock.service");
const { seedCatalogIfColdStart } = require("./coldStart.service");
const { CURATED_DEFS, runCurationAggregation } = require("./engagementRanking.service");

const SYNC_INTERVAL_MS = 48 * 60 * 60 * 1000; // 48 hours
const FAILED_SYNC_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes cooldown after failed background sync
let syncInFlight = null;
let lastBackgroundAttemptAt = 0;

async function syncAllCuratedPlaylists() {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const startedAt = new Date();
    const locked = await acquireSyncLock();
    if (!locked) {
      await CatalogSyncLog.create({
        status: "skipped",
        startedAt,
        finishedAt: new Date(),
        durationMs: 0,
        playlists: [],
        error: "Sync lock already held by another process",
      }).catch(() => {});
      return { status: "skipped", playlists: [] };
    }

    const playlistStats = [];
    const selectedTrackIds = [];
    let successCount = 0;

    try {
      await seedCatalogIfColdStart();

      for (const def of CURATED_DEFS) {
        const stat = {
          slug: def.slug,
          attempted: 1,
          matched: 0,
          failed: 0,
          retainedPrevious: false,
        };

        try {
          const { ids, coverArt } = await runCurationAggregation(def, selectedTrackIds);
          stat.matched = ids.length;
          selectedTrackIds.push(...ids);

          if (ids.length > 0) {
            const now = new Date();
            const nextSyncAt = new Date(now.getTime() + SYNC_INTERVAL_MS);
            await playlistModel.findOneAndUpdate(
              { slug: def.slug, isSystem: true },
              {
                $set: {
                  name: def.name,
                  description: def.description,
                  coverArt,
                  isSystem: true,
                  source: "ruvibe",
                  lastSyncedAt: now,
                  nextSyncAt,
                  musics: ids,
                },
              },
              { upsert: true, returnDocument: "after" }
            );
            successCount += 1;
          } else {
            stat.retainedPrevious = true;
          }
        } catch (err) {
          stat.failed = 1;
          stat.retainedPrevious = true;
          stat.error = err.message;
        }

        playlistStats.push(stat);
      }

      const finishedAt = new Date();
      const status =
        successCount === CURATED_DEFS.length
          ? "success"
          : successCount > 0
          ? "partial"
          : "failed";

      await CatalogSyncLog.create({
        status,
        startedAt,
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        playlists: playlistStats,
      }).catch(() => {});

      if (status === "failed") {
        throw new Error("All curated playlists failed to synchronize; previous catalogs retained.");
      }

      return playlistStats;
    } catch (err) {
      const finishedAt = new Date();
      if (playlistStats.length === 0) {
        await CatalogSyncLog.create({
          status: "failed",
          startedAt,
          finishedAt,
          durationMs: finishedAt.getTime() - startedAt.getTime(),
          playlists: playlistStats,
          error: err.message,
        }).catch(() => {});
      }
      throw err;
    } finally {
      await releaseSyncLock();
    }
  })().finally(() => {
    syncInFlight = null;
  });

  return syncInFlight;
}

function triggerStaleRefresh(playlists, { completeCatalog = true } = {}) {
  const autoPlaylists = (playlists || []).filter((p) => p.source !== "manual");
  const now = Date.now();
  const isStale =
    (completeCatalog && CURATED_DEFS.some(({ slug }) => !autoPlaylists.some((p) => p.slug === slug))) ||
    autoPlaylists.some((p) => {
      if (p.nextSyncAt) return now >= new Date(p.nextSyncAt).getTime();
      return !p.lastSyncedAt || now - new Date(p.lastSyncedAt).getTime() >= SYNC_INTERVAL_MS;
    });

  if (isStale) {
    if (syncInFlight || now - lastBackgroundAttemptAt < FAILED_SYNC_COOLDOWN_MS) {
      return;
    }
    lastBackgroundAttemptAt = now;
    syncAllCuratedPlaylists().catch((err) =>
      console.warn("Background curated playlist sync failed:", err.message)
    );
  }
}

async function getSyncLogs(limit = 10) {
  return CatalogSyncLog.find()
    .sort({ startedAt: -1 })
    .limit(Math.min(50, Math.max(1, Number(limit) || 10)));
}

module.exports = {
  SYNC_INTERVAL_MS,
  syncAllCuratedPlaylists,
  triggerStaleRefresh,
  getSyncLogs,
};
