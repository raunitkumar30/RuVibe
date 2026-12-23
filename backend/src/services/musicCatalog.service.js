const mongoose = require("mongoose");
const musicModel = require("../models/music.model");
const albumModel = require("../models/album.model");
const playlistModel = require("../models/playlist.model");
const musicApiService = require("./musicApi.service");
const { escapeRegex } = require("../utils/sanitization");
const { dedupeTracks } = require("../utils/deduplicator");

async function getAllMusics({ page = 1, limit = 15 }) {
  const skip = (page - 1) * limit;

  let upstreamFailed = false;
  const [chartSongs, localMusics] = await Promise.all([
    musicApiService.fetchLiveTopCharts(limit, page).catch((err) => {
      upstreamFailed = true;
      console.warn("Live chart fetch error fallback:", err.message);
      return [];
    }),
    page === 1
      ? musicModel.find({ isUploaded: true }).limit(10).populate("artist", "username email")
      : [],
  ]);

  if (upstreamFailed && localMusics.length === 0) {
    return {
      status: 503,
      body: {
        message: "Catalog temporarily unavailable. Please retry.",
        catalogStatus: "unavailable",
        page,
        limit,
        total: 0,
        hasMore: false,
        musics: [],
      },
    };
  }

  const combined = chartSongs.length > 0 ? [...chartSongs, ...localMusics] : localMusics;

  const formatted = combined.map((track, i) => {
    const globalIndex = skip + i + 1;
    const obj = track.toObject ? track.toObject() : track;
    return {
      ...obj,
      artist: obj.artistName || obj.artist,
      rank: String(globalIndex).padStart(2, "0"),
    };
  });

  return {
    status: 200,
    body: {
      message: upstreamFailed
        ? "Showing available local uploads while external catalog is temporarily unavailable"
        : "All musics fetched successfully",
      catalogStatus: upstreamFailed ? "partial" : "ok",
      degraded: upstreamFailed,
      page,
      limit,
      total: formatted.length,
      hasMore: !upstreamFailed && chartSongs.length === limit,
      musics: formatted,
    },
  };
}

async function getTopArtists({ page = 1, limit = 18, q = "" }) {
  const result = await musicApiService.fetchTopArtists(page, limit, q);
  return {
    message: "Top artists fetched successfully",
    catalogStatus: "ok",
    page,
    limit,
    artists: result.artists,
    hasMore: result.hasMore,
    total: result.total,
  };
}

async function getAllAlbums({ page = 1, limit = 18, query = "" }) {
  let upstreamFailed = false;
  const [dynamicResult, localResults] = await Promise.all([
    musicApiService.fetchTopAlbums(page, limit, query).catch((err) => {
      upstreamFailed = true;
      console.warn("Dynamic albums fetch fallback:", err.message);
      return { albums: [], hasMore: false };
    }),
    page === 1 && !query
      ? albumModel
          .find()
          .limit(6)
          .select("title artist musics")
          .populate("artist", "username email")
          .exec()
          .catch((err) => {
            console.warn("Local albums query fallback:", err.message);
            return [];
          })
      : [],
  ]);

  const dynamicAlbums = dynamicResult?.albums || [];
  const localAlbums = localResults
    .filter((album) => album.musics?.length > 0)
    .map((album) => ({
      _id: album._id,
      title: album.title,
      artist: album.artist || { username: "Artist" },
      coverArt:
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
      year: "2026",
      language: "LOCAL",
    }));

  if (upstreamFailed && localAlbums.length === 0) {
    return {
      status: 503,
      body: {
        message: "Albums catalog temporarily unavailable. Please retry.",
        catalogStatus: "unavailable",
        albums: [],
        page,
        hasMore: false,
      },
    };
  }

  const combined = dynamicAlbums.length > 0 ? [...dynamicAlbums, ...localAlbums] : localAlbums;

  return {
    status: 200,
    body: {
      message: upstreamFailed
        ? "Showing available local albums while external catalog is temporarily unavailable"
        : "All albums fetched successfully",
      catalogStatus: upstreamFailed ? "partial" : "ok",
      degraded: upstreamFailed,
      albums: combined,
      page,
      hasMore: !upstreamFailed && (dynamicResult?.hasMore ?? true),
    },
  };
}

async function getAlbumById(albumId) {
  if (String(albumId).startsWith("album_") || !String(albumId).match(/^[0-9a-fA-F]{24}$/)) {
    const dynamicAlbum = await musicApiService.fetchAlbumDetails(albumId);
    if (dynamicAlbum) {
      return {
        status: 200,
        body: {
          message: "Dynamic album fetched successfully",
          album: dynamicAlbum,
        },
      };
    }
  }

  try {
    const album = await albumModel
      .findById(albumId)
      .populate("artist", "username email")
      .populate("musics", "title uri duration coverArt");

    if (album) {
      return {
        status: 200,
        body: {
          message: "Album fetched successfully",
          album,
        },
      };
    }
  } catch (err) {
    console.warn("MongoDB album lookup error:", err.message);
  }

  const fallbackAlbum = await musicApiService.fetchAlbumDetails(albumId);
  if (fallbackAlbum) {
    return {
      status: 200,
      body: {
        message: "Dynamic album fetched successfully",
        album: fallbackAlbum,
      },
    };
  }

  return {
    status: 404,
    body: { message: "Album not found" },
  };
}

function scoreTextMatch(value, query) {
  const text = String(value || "").trim().toLowerCase();
  const q = String(query || "").trim().toLowerCase();
  if (!text || !q) return 0;
  if (text === q) return 100;
  if (text.startsWith(q)) return 65;
  const wordRegex = new RegExp(`\\b${escapeRegex(q)}\\b`, "i");
  if (wordRegex.test(text)) return 45;
  if (text.includes(q)) return 20;
  return 0;
}

function dedupeByKey(items, getKey) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = getKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

async function searchMusic({ cleanQuery, artistOnly = false, page = 1, limit = 30, userId = null }) {
  const safeRegex = new RegExp(escapeRegex(cleanQuery), "i");
  const isFirstPage = page === 1;

  let upstreamFailed = false;
  const [localMusics, globalMusics, artistSearchRes, albumSearchRes, localAlbums, matchedPlaylists] =
    await Promise.all([
      isFirstPage
        ? musicModel
            .find({
              $or: [
                { title: { $regex: safeRegex } },
                { genre: { $regex: safeRegex } },
                { artistName: { $regex: safeRegex } },
              ],
            })
            .populate("artist", "username email role")
            .limit(12)
        : Promise.resolve([]),
      (artistOnly
        ? musicApiService.searchArtistTracks(cleanQuery, limit, page)
        : musicApiService.searchGlobalTracks(cleanQuery, limit, page)
      ).catch((err) => {
        upstreamFailed = true;
        console.warn("Upstream search error fallback:", err.message);
        return [];
      }),
      isFirstPage && !artistOnly
        ? musicApiService.fetchTopArtists(1, 8, cleanQuery).catch(() => ({ artists: [] }))
        : Promise.resolve({ artists: [] }),
      isFirstPage && !artistOnly
        ? musicApiService.fetchTopAlbums(1, 8, cleanQuery).catch(() => ({ albums: [] }))
        : Promise.resolve({ albums: [] }),
      isFirstPage && !artistOnly && mongoose.connection.readyState === 1
        ? albumModel
            .find({ title: { $regex: safeRegex } })
            .populate("artist", "username email")
            .limit(6)
            .exec()
            .catch(() => [])
        : Promise.resolve([]),
      isFirstPage && !artistOnly && mongoose.connection.readyState === 1
        ? playlistModel
            .find({
              $and: [
                {
                  $or: [
                    { name: { $regex: safeRegex } },
                    { description: { $regex: safeRegex } },
                  ],
                },
                {
                  $or: [
                    { isSystem: true },
                    { source: "manual" },
                    ...(userId ? [{ user: userId }] : []),
                  ],
                },
              ],
            })
            .populate({
              path: "musics",
              select: "coverArt",
              options: { limit: 4 },
            })
            .limit(8)
            .exec()
            .catch(() => [])
        : Promise.resolve([]),
    ]);

  const normalizedLocal = localMusics
    .map((track) => {
      const obj = track.toObject ? track.toObject() : track;
      const artistId =
        obj.artistId ||
        (obj.artist?._id ? String(obj.artist._id) : undefined);
      return {
        ...obj,
        artist: obj.artistName || obj.artist,
        ...(artistId ? { artistId } : {}),
      };
    })
    .filter((obj) => {
      if (!artistOnly) return true;
      const art =
        typeof obj.artist === "object"
          ? obj.artist?.username || obj.artist?.name || ""
          : obj.artist || "";
      return String(art).toLowerCase().includes(cleanQuery.toLowerCase());
    });

  if (upstreamFailed && normalizedLocal.length === 0) {
    return {
      status: 503,
      body: {
        message: "Search catalog temporarily unavailable. Please retry.",
        catalogStatus: "unavailable",
        page,
        limit,
        hasMore: false,
        totalResults: 0,
        musics: [],
        artists: [],
        albums: [],
        playlists: [],
      },
    };
  }

  const dedupedTracks = dedupeTracks([...normalizedLocal, ...globalMusics]).sort((a, b) => {
    const aArtist = typeof a.artist === "string" ? a.artist : a.artist?.username || a.artist?.name || "";
    const bArtist = typeof b.artist === "string" ? b.artist : b.artist?.username || b.artist?.name || "";
    const aScore =
      Math.max(scoreTextMatch(a.title, cleanQuery), scoreTextMatch(aArtist, cleanQuery) * 0.85) +
      (a.isPlayable !== false ? 15 : 0);
    const bScore =
      Math.max(scoreTextMatch(b.title, cleanQuery), scoreTextMatch(bArtist, cleanQuery) * 0.85) +
      (b.isPlayable !== false ? 15 : 0);
    return bScore - aScore;
  });

  const formattedArtists = isFirstPage
    ? dedupeByKey(
        (artistSearchRes?.artists || []).map((art) => ({
          ...art,
          _id: String(art._id || art.id || `artist_${art.name}`),
          id: String(art.id || art._id || `artist_${art.name}`),
          artistId: String(art.id || art._id || `artist_${art.name}`),
        })),
        (art) => String(art.name || "").toLowerCase()
      ).sort((a, b) => scoreTextMatch(b.name, cleanQuery) - scoreTextMatch(a.name, cleanQuery))
    : [];

  const formattedLocalAlbums = localAlbums
    .filter((album) => album.musics?.length > 0)
    .map((album) => ({
      _id: String(album._id),
      albumId: String(album._id),
      title: album.title,
      artist: album.artist || { username: "Artist" },
      artistName: album.artist?.username || "Artist",
      coverArt:
        album.coverArt ||
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
      year: "2026",
      language: "LOCAL",
    }));

  const formattedAlbums = isFirstPage
    ? dedupeByKey(
        [
          ...formattedLocalAlbums,
          ...(albumSearchRes?.albums || []).map((alb) => ({
            ...alb,
            _id: String(alb._id || `album_${alb.albumid || alb.id}`),
            albumId: String(alb._id || `album_${alb.albumid || alb.id}`),
          })),
        ],
        (alb) => String(alb._id || "").toLowerCase()
      ).sort((a, b) => scoreTextMatch(b.title, cleanQuery) - scoreTextMatch(a.title, cleanQuery))
    : [];

  const formattedPlaylists = isFirstPage
    ? dedupeByKey(
        matchedPlaylists.map((pl) => {
          const coverImages = (pl.musics || [])
            .map((m) => m?.coverArt)
            .filter(Boolean)
            .slice(0, 4);
          return {
            _id: String(pl._id),
            slug: pl.slug || undefined,
            name: pl.name,
            description: pl.description || "",
            coverArt: pl.coverArt || coverImages[0] || "",
            coverImages,
            trackCount: Array.isArray(pl.musics) ? pl.musics.length : 0,
            isSystem: Boolean(pl.isSystem),
            source: pl.source || "user",
          };
        }),
        (pl) => String(pl._id)
      ).sort((a, b) => scoreTextMatch(b.name, cleanQuery) - scoreTextMatch(a.name, cleanQuery))
    : [];

  return {
    status: 200,
    body: {
      message: upstreamFailed
        ? "Showing available local uploads while external search is temporarily unavailable"
        : "Search completed successfully",
      catalogStatus: upstreamFailed ? "partial" : "ok",
      degraded: upstreamFailed,
      page,
      limit,
      hasMore: !upstreamFailed && globalMusics.length >= limit,
      totalResults: dedupedTracks.length,
      musics: dedupedTracks,
      artists: formattedArtists,
      albums: formattedAlbums,
      playlists: formattedPlaylists,
    },
  };
}

async function getSongRadioQueue({ musicId, title = "", artist = "", limit = 15 }) {
  let seedTitle = String(title || "").trim();
  let seedArtist = String(artist || "").trim();

  if ((!seedTitle || !seedArtist) && /^[a-f0-9]{24}$/i.test(musicId)) {
    const doc = await musicModel.findById(musicId).populate("artist", "username");
    if (doc) {
      seedTitle = seedTitle || doc.title;
      seedArtist = seedArtist || doc.artistName || doc.artist?.username || "";
    }
  }

  if (!seedTitle && !seedArtist) {
    return {
      status: 400,
      body: { message: "Provide title or artist query parameters" },
    };
  }

  const candidates = await musicApiService.getSimilarTracks(seedArtist, seedTitle, limit + 3);
  const tracks = dedupeTracks(candidates)
    .filter((t) => String(t._id) !== musicId)
    .slice(0, limit);

  return {
    status: 200,
    body: { seedTrackId: musicId, tracks },
  };
}

module.exports = {
  getAllMusics,
  getTopArtists,
  getAllAlbums,
  getAlbumById,
  searchMusic,
  getSongRadioQueue,
};
