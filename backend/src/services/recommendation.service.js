const { trackIdentity } = require("../utils/trackIdentity");
const musicModel = require("../models/music.model");
const playlistModel = require("../models/playlist.model");
const userModel = require("../models/user.model");
const musicApiService = require("./musicApi.service");
const { escapeRegex } = require("../utils/sanitization");
const { dedupeTracks } = require("../utils/deduplicator");

async function getPersonalizedMixes(userId) {
  const user = await userModel
    .findById(userId)
    .select("listeningHistory likedSongs preferences followedArtists");
  if (!user) {
    return { status: 404, body: { message: "User not found" } };
  }

  const history = Array.isArray(user.listeningHistory) ? user.listeningHistory : [];
  const liked = Array.isArray(user.likedSongs) ? user.likedSongs : [];
  const prefs = user.preferences || {};
  const heardIds = new Set(history.map((h) => String(h?._id || h)));

  const onRepeat = [...history]
    .sort((a, b) => (Number(b?.playCount) || 0) - (Number(a?.playCount) || 0))
    .slice(0, 15);

  const seedGenre =
    prefs.genres?.[0] ||
    history[0]?.genre ||
    liked[0]?.genre ||
    "Trending";
  const seedArtist =
    prefs.artists?.[0] ||
    user.followedArtists?.[0] ||
    history[0]?.artist ||
    liked[0]?.artist ||
    "";

  const playableFilter = { playbackType: { $ne: "unavailable" }, uri: { $exists: true, $ne: "" } };
  const genreRegex = new RegExp(escapeRegex(seedGenre), "i");
  const artistRegex = seedArtist ? new RegExp(escapeRegex(seedArtist), "i") : null;

  const [dbDiscoverCandidates, dbArtistCandidates] = await Promise.all([
    musicModel
      .find({
        ...playableFilter,
        $or: [
          { genres: { $in: prefs.genres?.length ? prefs.genres : [seedGenre] } },
          { genre: genreRegex },
          ...(prefs.languages?.length ? [{ language: { $in: prefs.languages } }] : []),
        ],
      })
      .sort({ playCount: -1, likesCount: -1, releaseDate: -1 })
      .limit(25)
      .catch(() => []),
    artistRegex
      ? musicModel
          .find({
            ...playableFilter,
            $or: [{ artistName: artistRegex }, { genre: genreRegex }],
          })
          .sort({ playCount: -1, releaseDate: -1 })
          .limit(15)
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const unheardDb = dbDiscoverCandidates
    .map((t) => (t.toObject ? t.toObject() : t))
    .filter((t) => !heardIds.has(String(t._id)));

  let externalGenre = [];
  let externalArtist = [];
  if (unheardDb.length < 5) {
    externalGenre = await musicApiService.searchGlobalTracks(`${seedGenre} hits`, 12, 1).catch(() => []);
  }
  if (seedArtist && dbArtistCandidates.length < 5) {
    externalArtist = await musicApiService.searchGlobalTracks(seedArtist, 12, 1).catch(() => []);
  }

  const discoverWeekly = dedupeTracks([...unheardDb, ...externalGenre]).slice(0, 15);
  const dailyMix = dedupeTracks([
    ...dbArtistCandidates.map((t) => (t.toObject ? t.toObject() : t)),
    ...liked.slice(0, 4),
    ...externalArtist,
  ]).slice(0, 15);

  return {
    status: 200,
    body: {
      mixes: [
        {
          slug: "on-repeat",
          name: "On Repeat",
          description: "Songs you play most often.",
          tracks: onRepeat,
        },
        {
          slug: "discover-weekly",
          name: "Discover Weekly",
          description: `Unheard ${seedGenre} tracks matched to your taste.`,
          tracks: discoverWeekly,
        },
        {
          slug: "daily-mix-1",
          name: seedArtist ? `Daily Mix • ${seedArtist}` : "Daily Mix 1",
          description: "Built from your favourite artists and similar genres.",
          tracks: dailyMix,
        },
      ],
    },
  };
}

async function generateAiPlaylist({ userId, mood, genres, languages, name, saveToLibrary = true }) {
  const queries = [];
  const lang = languages[0] || "";
  if (mood) queries.push(`${lang} ${mood} songs`.trim());
  for (const g of genres.slice(0, 2)) {
    queries.push(`${lang} ${g} hits`.trim());
  }

  const batches = await Promise.all(
    queries.map((q) => musicApiService.searchGlobalTracks(q, 10, 1).catch(() => []))
  );
  const seen = new Set();
  const tracks = [];
  for (const batch of batches) {
    for (const t of batch) {
      const key = String(t._id || t.uri);
      if (!seen.has(key) && t.uri) {
        seen.add(key);
        tracks.push(t);
      }
    }
  }

  const finalTracks = tracks.slice(0, 20);
  const playlistName =
    String(name || "").trim().slice(0, 120) ||
    `${mood || genres[0]} Mix`.trim();

  if (!saveToLibrary) {
    return {
      status: 200,
      body: {
        message: "AI playlist generated",
        playlist: { name: playlistName, source: "ai", musics: finalTracks },
        tracks: finalTracks,
      },
    };
  }

  const savedIds = [];
  let coverArt = "";
  for (const t of finalTracks) {
    const { source, providerTrackId: providerId } = trackIdentity(t);
    const doc = await musicModel.findOneAndUpdate(
      providerId ? { source, providerTrackId: providerId } : { uri: t.uri },
      {
        $setOnInsert: {
          title: String(t.title || "Unknown Title").slice(0, 200),
          uri: String(t.uri || ""),
          source,
          providerTrackId: providerId || undefined,
          playbackType: t.isPreview ? "preview" : "full",
          artistName: String(t.artist || "Artist").slice(0, 100),
          isUploaded: false,
          coverArt: t.coverArt || "",
          duration: Number(t.duration) || 0,
          genre: String(t.genre || genres[0] || "Music").slice(0, 50),
        },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );
    savedIds.push(doc._id);
    if (!coverArt && doc.coverArt) coverArt = doc.coverArt;
  }

  const created = await playlistModel.create({
    name: playlistName,
    description: `Curated for ${[mood, ...genres, ...languages].filter(Boolean).join(" • ")}`,
    coverArt,
    user: userId,
    isSystem: false,
    source: "ai",
    musics: savedIds,
  });

  const populated = await playlistModel.findById(created._id).populate("musics");
  return {
    status: 201,
    body: {
      message: "AI playlist generated and saved",
      playlist: populated,
      tracks: populated?.musics || finalTracks,
    },
  };
}

async function getSavedAiMixes(userId) {
  return playlistModel
    .find({ user: userId, source: "ai", isSystem: { $ne: true } })
    .populate("musics", "title artistName coverArt duration uri source providerTrackId playbackType")
    .sort({ createdAt: -1 });
}

module.exports = {
  getPersonalizedMixes,
  generateAiPlaylist,
  getSavedAiMixes,
};
