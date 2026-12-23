require("dotenv").config();
const mongoose = require("mongoose");
const musicModel = require("../src/models/music.model");
const playlistModel = require("../src/models/playlist.model");
const musicApiService = require("../src/services/musicApi.service");
const { pickAccurateMatch, normalizeManualKey } = require("../src/utils/trackMatcher");

const DEFAULT_CONCURRENCY = 2;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function searchWithRateLimitRetry(query, stats, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    stats.externalApiRequests += 1;
    try {
      return await musicApiService.searchGlobalTracks(query, 8, 1);
    } catch (err) {
      const status = err?.response?.status;
      const retryAfterHeader = err?.response?.headers?.["retry-after"];
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : 0;
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? retryAfterSec * 1000
          : 400 * (attempt + 1);
      if (attempt < maxRetries && (!status || status === 429 || status >= 500)) {
        await sleep(delayMs);
        continue;
      }
      return [];
    }
  }
  return [];
}

async function resolveManualTracks({
  apply = false,
  concurrency = DEFAULT_CONCURRENCY,
  logger = console,
} = {}) {
  const startedAt = Date.now();
  const manualPlaylists = await playlistModel
    .find({ isSystem: true, source: "manual" })
    .select("_id slug musics");

  const referencedIds = [
    ...new Set(
      manualPlaylists.flatMap((pl) => (pl.musics || []).map((id) => String(id)))
    ),
  ];

  const unresolvedDocs = await musicModel.find({
    _id: { $in: referencedIds },
    $or: [
      { playbackType: "unavailable" },
      { providerTrackId: { $exists: false } },
      { providerTrackId: "" },
    ],
  });

  // Deduplicate external searches by normalized manual key
  const queryCache = new Map();
  const stats = {
    mode: apply ? "apply" : "dry-run",
    manualPlaylistsCount: manualPlaylists.length,
    unresolvedTracksFound: unresolvedDocs.length,
    matchedTracks: 0,
    stillUnavailable: 0,
    existingTracksReused: 0,
    duplicateDocumentsPrevented: 0,
    externalApiRequests: 0,
  };

  let cursor = 0;
  async function worker() {
    while (cursor < unresolvedDocs.length) {
      const idx = cursor;
      cursor += 1;
      const doc = unresolvedDocs[idx];
      const title = String(doc.title || "").trim();
      const artist = String(doc.artistName || "").trim();
      const key = doc.manualKey || normalizeManualKey(title, artist);

      let best = queryCache.get(key);
      if (best === undefined) {
        const searchQuery = `${title} ${artist.split(",")[0] || ""}`.trim();
        const candidates = await searchWithRateLimitRetry(searchQuery, stats);
        best = pickAccurateMatch(candidates, title, artist) || null;
        queryCache.set(key, best);
      }

      if (!best) {
        stats.stillUnavailable += 1;
        continue;
      }

      const providerTrackId = String(
        best.providerTrackId ||
          String(best._id || "").replace(/^(?:album_song_|global_|chart_|jiosaavn_)/, "")
      ).trim();

      if (!providerTrackId) {
        stats.stillUnavailable += 1;
        continue;
      }

      stats.matchedTracks += 1;
      if (!apply) continue;

      // Reuse an existing JioSaavn document if one already exists for this providerTrackId
      const existingProviderDoc = await musicModel.findOne({
        source: "jiosaavn",
        providerTrackId,
        _id: { $ne: doc._id },
      });

      if (existingProviderDoc) {
        stats.existingTracksReused += 1;
        stats.duplicateDocumentsPrevented += 1;
        // Point manual playlists referencing the placeholder doc to the canonical existing doc
        await playlistModel.updateMany(
          { isSystem: true, source: "manual", musics: doc._id },
          { $set: { "musics.$[elem]": existingProviderDoc._id } },
          { arrayFilters: [{ elem: doc._id }] }
        );
        continue;
      }

      try {
        await musicModel.updateOne(
          { _id: doc._id },
          {
            $set: {
              source: "jiosaavn",
              providerTrackId,
              artistId: best.artistId || undefined,
              album: best.album || doc.album || "Single",
              albumId: best.albumId || undefined,
              coverArt: best.coverArt || doc.coverArt,
              duration: Number(best.duration) || doc.duration || 0,
              genre: best.genre || doc.genre || "Music",
              playbackType: "full",
              uri: "", // Never permanently store temporary streaming URLs
              metadataSource: "ruvibe",
              lastSyncedAt: new Date(),
            },
          }
        );
      } catch (err) {
        if (err?.code === 11000) {
          stats.duplicateDocumentsPrevented += 1;
        } else {
          throw err;
        }
      }
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, unresolvedDocs.length || 1));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  stats.executionTimeMs = Date.now() - startedAt;
  logger.log("[resolveManualTracks] Summary:", JSON.stringify(stats, null, 2));
  return stats;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply") && !args.has("--dry-run");
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("Error: MONGO_URI environment variable is required.");
    process.exit(1);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    await resolveManualTracks({ apply });
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Manual track resolution failed:", err);
    process.exit(1);
  });
}

module.exports = {
  resolveManualTracks,
};
