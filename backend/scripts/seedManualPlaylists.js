require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const musicModel = require("../src/models/music.model");
const playlistModel = require("../src/models/playlist.model");
const { toPlaylistSlug, normalizeManualKey } = require("../src/utils/trackMatcher");

const DEFAULT_JSON_PATH = path.join(__dirname, "../src/data/RuVibe-song-lists.json");

function buildUniqueSlugs(playlists) {
  const used = new Set();
  return playlists.map((pl) => {
    const base = toPlaylistSlug(pl.name) || "curated-playlist";
    let slug = base;
    let counter = 2;
    while (used.has(slug)) {
      slug = `${base.slice(0, 72)}-${counter}`;
      counter += 1;
    }
    used.add(slug);
    return { ...pl, slug };
  });
}

async function seedManualPlaylists({
  jsonPath = DEFAULT_JSON_PATH,
  apply = false,
  logger = console,
} = {}) {
  const startedAt = Date.now();
  const raw = fs.readFileSync(jsonPath, "utf8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("RuVibe-song-lists.json must contain an array of playlists");
  }

  const playlists = buildUniqueSlugs(parsed);
  const totalEntries = playlists.reduce(
    (sum, pl) => sum + (Array.isArray(pl.songs) ? pl.songs.length : 0),
    0
  );

  // Deduplicate unique tracks across all playlists in the JSON
  const uniqueEntries = new Map();
  for (const pl of playlists) {
    for (const song of pl.songs || []) {
      const title = String(song?.title || "").trim();
      const artist = String(song?.artist || "Artist").trim();
      if (!title) continue;
      const key = normalizeManualKey(title, artist);
      if (!uniqueEntries.has(key)) {
        uniqueEntries.set(key, { title, artist, key });
      }
    }
  }

  const existingDocs = await musicModel
    .find({ manualKey: { $in: [...uniqueEntries.keys()] } })
    .select("_id manualKey source providerTrackId playbackType coverArt");

  const docByKey = new Map();
  for (const doc of existingDocs) {
    if (doc.manualKey) docByKey.set(doc.manualKey, doc);
  }

  let existingReused = 0;
  let createdCount = 0;
  let duplicatesPrevented = totalEntries - uniqueEntries.size;
  let slugConflicts = 0;

  for (const [key, entry] of uniqueEntries.entries()) {
    if (docByKey.has(key)) {
      existingReused += 1;
      continue;
    }

    if (!apply) continue;

    try {
      const created = await musicModel.findOneAndUpdate(
        { manualKey: key },
        {
          $setOnInsert: {
            title: entry.title,
            artistName: entry.artist,
            source: "manual",
            playbackType: "unavailable",
            uri: "",
            manualKey: key,
            isUploaded: false,
            metadataSource: "ruvibe",
          },
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
      docByKey.set(key, created);
      createdCount += 1;
    } catch (err) {
      if (err?.code === 11000) {
        const existing = await musicModel.findOne({ manualKey: key });
        if (existing) {
          docByKey.set(key, existing);
          duplicatesPrevented += 1;
        }
      } else {
        throw err;
      }
    }
  }

  const playlistResults = [];
  for (const pl of playlists) {
    const conflict = await playlistModel
      .findOne({ slug: pl.slug, isSystem: true, source: { $ne: "manual" } })
      .select("_id slug source");

    if (conflict) {
      slugConflicts += 1;
      logger.warn(
        `[seedManualPlaylists] Slug conflict for "${pl.slug}" (owned by source="${conflict.source}"). Skipping.`
      );
      continue;
    }

    const musics = [];
    for (const song of pl.songs || []) {
      const title = String(song?.title || "").trim();
      const artist = String(song?.artist || "Artist").trim();
      if (!title) continue;
      const key = normalizeManualKey(title, artist);
      const doc = docByKey.get(key);
      if (doc?._id) musics.push(doc._id);
    }

    const firstCover =
      (pl.songs || [])
        .map((s) => docByKey.get(normalizeManualKey(s.title, s.artist))?.coverArt)
        .find((c) => typeof c === "string" && c.trim() !== "") || "";

    if (apply) {
      await playlistModel.findOneAndUpdate(
        { slug: pl.slug, isSystem: true, source: "manual" },
        {
          $set: {
            name: pl.name,
            description: `Curated ${pl.name} playlist`,
            slug: pl.slug,
            isSystem: true,
            source: "manual",
            sourceUrl: pl.sourceUrl || "",
            coverArt: firstCover,
            musics,
          },
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
    }

    playlistResults.push({
      name: pl.name,
      slug: pl.slug,
      entries: (pl.songs || []).length,
    });
  }

  const summary = {
    mode: apply ? "apply" : "dry-run",
    totalPlaylists: playlists.length,
    playlistsProcessed: playlistResults.length,
    totalEntries,
    uniqueMusicDocuments: uniqueEntries.size,
    existingTracksReused: existingReused,
    newMusicDocumentsCreated: apply ? createdCount : 0,
    duplicateDocumentsPrevented: duplicatesPrevented,
    slugConflicts,
    externalApiRequests: 0,
    executionTimeMs: Date.now() - startedAt,
  };

  logger.log("[seedManualPlaylists] Summary:", JSON.stringify(summary, null, 2));
  return summary;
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
    await seedManualPlaylists({ apply });
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Manual playlist seeding failed:", err);
    process.exit(1);
  });
}

module.exports = {
  buildUniqueSlugs,
  seedManualPlaylists,
};
