const mongoose = require("mongoose");
const musicModel = require("../models/music.model");

const PLAYABLE_MATCH = {
  source: { $ne: "legacy" },
  playbackType: { $nin: ["unavailable", "preview"] },
  uri: { $exists: true, $ne: "" },
};

const CURATED_DEFS = [
  {
    slug: "trending-on-ruvibe",
    name: "Trending on RuVibe",
    description: "Most played and liked tracks across RuVibe.",
    match: PLAYABLE_MATCH,
    sort: { recent7dScore: -1, popularityScore: -1, releaseDate: -1 },
    limit: 25,
    seedQuery: "Trending Hits",
    seedQueries: ["Trending Hindi Hits", "Top Songs India"],
    seedTags: { genres: ["Trending", "Pop"], moods: ["Upbeat"], energy: 0.72 },
  },
  {
    slug: "bollywood-hits",
    name: "Bollywood Hits",
    description: "Popular Bollywood & Hindi favorites.",
    match: {
      ...PLAYABLE_MATCH,
      $or: [
        { language: /hindi/i },
        { genre: /hindi|bollywood/i },
        { genres: { $in: ["Bollywood", "Hindi", "BOLLYWOOD", "HINDI"] } },
      ],
    },
    sort: { popularityScore: -1, releaseDate: -1 },
    limit: 25,
    seedQuery: "Bollywood Top Hits",
    seedQueries: ["Bollywood Top Hits", "Arijit Singh Hits"],
    seedTags: { language: "Hindi", genres: ["Bollywood", "Pop"], moods: ["Romantic"], energy: 0.65 },
  },
  {
    slug: "punjabi-vibes",
    name: "Punjabi Vibes",
    description: "Top Punjabi tracks and energetic rhythms.",
    match: {
      ...PLAYABLE_MATCH,
      $or: [
        { language: /punjabi/i },
        { genre: /punjabi/i },
        { genres: { $in: ["Punjabi", "PUNJABI"] } },
      ],
    },
    sort: { popularityScore: -1, releaseDate: -1 },
    limit: 20,
    seedQuery: "Punjabi Top Hits",
    seedQueries: ["Punjabi Top Hits", "Diljit Dosanjh Hits"],
    seedTags: { language: "Punjabi", genres: ["Punjabi", "Hip-Hop"], moods: ["Energetic"], energy: 0.8 },
  },
  {
    slug: "chill-mix",
    name: "Chill Mix",
    description: "Chill, acoustic, and relaxed tracks to unwind.",
    match: {
      ...PLAYABLE_MATCH,
      $or: [
        { moods: { $in: ["Chill", "Acoustic", "Relaxed", "Lo-Fi"] } },
        { genres: { $in: ["Chill", "Acoustic", "Lo-Fi", "Ambient"] } },
        { genre: /chill|acoustic|lo-fi|ambient/i },
        { energy: { $lte: 0.5 } },
      ],
    },
    sort: { popularityScore: -1, releaseDate: -1 },
    limit: 20,
    seedQuery: "Chill Acoustic Hindi",
    seedQueries: ["Chill Acoustic Hindi", "Lo-Fi Bollywood"],
    seedTags: { genres: ["Acoustic", "Chill"], moods: ["Chill", "Relaxed"], energy: 0.38 },
  },
  {
    slug: "workout-mix",
    name: "Workout Mix",
    description: "High-energy music to power your session.",
    match: {
      ...PLAYABLE_MATCH,
      $or: [
        { moods: { $in: ["Workout", "Energetic", "Party"] } },
        { genres: { $in: ["Workout", "Dance", "Electronic", "Hip-Hop"] } },
        { genre: /workout|dance|electronic|hip-hop/i },
        { energy: { $gte: 0.7 } },
      ],
    },
    sort: { energy: -1, popularityScore: -1 },
    limit: 20,
    seedQuery: "Workout Party Hits",
    seedQueries: ["Workout Party Hits", "Bollywood Dance Hits"],
    seedTags: { genres: ["Dance", "Hip-Hop"], moods: ["Workout", "Energetic"], energy: 0.88 },
  },
  {
    slug: "pop-hits",
    name: "Pop Hits",
    description: "Pop anthems and recent listener favorites.",
    match: {
      ...PLAYABLE_MATCH,
      $or: [
        { genre: /pop/i },
        { genres: { $in: ["Pop", "POP"] } },
      ],
    },
    sort: { popularityScore: -1, releaseDate: -1 },
    limit: 20,
    seedQuery: "Pop Hits",
    seedQueries: ["Pop Hits", "Indie Pop India"],
    seedTags: { genres: ["Pop"], moods: ["Upbeat"], energy: 0.7 },
  },
  {
    slug: "new-releases",
    name: "New Releases",
    description: "Fresh tracks sorted by release date.",
    match: PLAYABLE_MATCH,
    sort: { releaseDate: -1, createdAt: -1 },
    limit: 20,
    seedQuery: "Latest Songs 2026",
    seedQueries: ["Latest Hindi Songs", "New Songs 2026"],
    seedTags: { genres: ["New Releases", "Pop"], moods: ["Fresh"], energy: 0.65 },
  },
];

async function runCurationAggregation(def, preferredExcludeIds = []) {
  const sevenDaysAgoKey = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const excludeObjectIds = preferredExcludeIds
    .filter((id) => mongoose.Types.ObjectId.isValid(String(id)))
    .map((id) => new mongoose.Types.ObjectId(String(id)));

  const sortStage =
    excludeObjectIds.length > 0 ? { alreadyUsed: 1, ...def.sort } : def.sort;

  const rows = await musicModel.aggregate([
    { $match: def.match },
    {
      $addFields: {
        alreadyUsed:
          excludeObjectIds.length > 0
            ? { $cond: [{ $in: ["$_id", excludeObjectIds] }, 1, 0] }
            : 0,
        recent7dScore: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: { $ifNull: ["$dailyStats", []] },
                  as: "day",
                  cond: { $gte: ["$$day.date", sevenDaysAgoKey] },
                },
              },
              as: "d",
              in: {
                $subtract: [
                  {
                    $add: [
                      { $multiply: [{ $ifNull: ["$$d.plays", 0] }, 2] },
                      { $ifNull: ["$$d.likes", 0] },
                    ],
                  },
                  { $ifNull: ["$$d.skips", 0] },
                ],
              },
            },
          },
        },
        popularityScore: {
          $subtract: [
            {
              $add: [
                { $multiply: [{ $ifNull: ["$playCount", 0] }, 2] },
                { $ifNull: ["$likesCount", 0] },
              ],
            },
            { $ifNull: ["$skipCount", 0] },
          ],
        },
      },
    },
    { $sort: sortStage },
    { $limit: def.limit },
    { $project: { _id: 1, coverArt: 1 } },
  ]);

  const seen = new Set();
  const ids = [];
  let coverArt = "";
  for (const row of rows) {
    const key = String(row._id);
    if (!seen.has(key)) {
      seen.add(key);
      ids.push(row._id);
      if (!coverArt && row.coverArt) coverArt = row.coverArt;
    }
  }
  return { ids, coverArt };
}

module.exports = {
  PLAYABLE_MATCH,
  CURATED_DEFS,
  runCurationAggregation,
};
