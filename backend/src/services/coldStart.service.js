const axios = require("axios");
const musicModel = require("../models/music.model");
const musicApiService = require("./musicApi.service");
const { withRetry } = require("../utils/retry");
const { classifyTrackMetadata } = require("../utils/metadataClassifier");
const { pickBestMatch } = require("../utils/deduplicator");
const { CURATED_DEFS } = require("./engagementRanking.service");

const LISTENBRAINZ_API_URL = "https://api.listenbrainz.org/1";
const MUSICBRAINZ_USER_AGENT =
  process.env.MUSICBRAINZ_USER_AGENT || "RuVibe/1.0 (https://ruvibe.vercel.app)";
const MIN_PER_COLLECTION = 5;

async function seedCatalogIfColdStart() {
  const missingDefs = [];
  for (const def of CURATED_DEFS) {
    const count = await musicModel.countDocuments(def.match);
    if (count < MIN_PER_COLLECTION) {
      missingDefs.push(def);
    }
  }

  if (missingDefs.length === 0) {
    return { seeded: 0, coveredCollections: CURATED_DEFS.length };
  }

  let seeded = 0;

  // Optional ListenBrainz enrichment when explicitly enabled
  if (process.env.ENABLE_EXTERNAL_DISCOVERY === "true") {
    try {
      const { data } = await withRetry(() =>
        axios.get(`${LISTENBRAINZ_API_URL}/stats/sitewide/recordings`, {
          params: { range: "week", count: 10 },
          headers: { "User-Agent": MUSICBRAINZ_USER_AGENT },
          timeout: 6000,
        })
      );
      const recs = data?.payload?.recordings || [];
      for (let i = 0; i < recs.length; i += 3) {
        const batch = recs.slice(i, i + 3);
        await Promise.all(
          batch.map(async (r) => {
            const candidates = await musicApiService
              .searchGlobalTracks(`${r.track_name} ${r.artist_name}`.trim(), 3, 1)
              .catch(() => []);
            const best = pickBestMatch(candidates, r.track_name, r.artist_name);
            if (!best?.uri) return;
            const providerId =
              best.providerTrackId ||
              String(best._id || "").replace(/^(global_|chart_|jiosaavn_)/, "");
            if (!providerId) return;
            const meta = classifyTrackMetadata(best);
            await musicModel.findOneAndUpdate(
              { source: "jiosaavn", providerTrackId: providerId },
              {
                $set: {
                  title: best.title,
                  artistId: best.artistId || undefined,
                  artistName: best.artist,
                  album: best.album || r.release_name || "Single",
                  albumId: best.albumId || undefined,
                  coverArt: best.coverArt,
                  genre: best.genre || "Music",
                  ...meta,
                  duration: best.duration || 0,
                  uri: best.uri,
                  isUploaded: false,
                  metadataSource: "listenbrainz",
                  playbackType: best.isPreview ? "preview" : "full",
                  lastSyncedAt: new Date(),
                },
              },
              { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
            );
            seeded += 1;
          })
        );
      }
    } catch (err) {
      console.warn("Optional ListenBrainz cold-start seed skipped:", err.message);
    }
  }

  // Seed only missing genre/mood/language collections from authorized catalog
  for (const def of missingDefs) {
    const queries =
      Array.isArray(def.seedQueries) && def.seedQueries.length > 0
        ? def.seedQueries
        : [def.seedQuery];
    let collectionSeeded = 0;

    for (const query of queries) {
      if (collectionSeeded > 0) break;
      try {
        const results = await withRetry(() =>
          musicApiService.searchGlobalTracks(query, 15, 1)
        );
        for (const item of results) {
          if (!item?.uri || item.isPreview) continue;
          const providerId =
            item.providerTrackId ||
            String(item._id || "").replace(/^(global_|chart_|jiosaavn_)/, "");
          if (!providerId) continue;

          const { genres, moods, ...restMeta } = classifyTrackMetadata(item, def.seedTags);
          await musicModel.findOneAndUpdate(
            { source: "jiosaavn", providerTrackId: providerId },
            {
              $set: {
                title: item.title,
                artistId: item.artistId || undefined,
                artistName: item.artist,
                album: item.album || "Single",
                albumId: item.albumId || undefined,
                coverArt: item.coverArt,
                genre: item.genre || "Music",
                ...restMeta,
                duration: item.duration || 0,
                uri: item.uri,
                isUploaded: false,
                metadataSource: "ruvibe",
                playbackType: "full",
                lastSyncedAt: new Date(),
              },
              $addToSet: {
                genres: { $each: genres },
                moods: { $each: moods },
              },
            },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
          );
          seeded += 1;
          collectionSeeded += 1;
        }
      } catch (err) {
        console.warn(`Cold-start seed warning for ${def.slug} (${query}):`, err.message);
      }
    }
  }

  return { seeded, seededCollections: missingDefs.map((d) => d.slug) };
}

module.exports = {
  MIN_PER_COLLECTION,
  seedCatalogIfColdStart,
};
