const musicModel = require("../models/music.model");
const albumModel = require("../models/album.model");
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

async function searchMusic({ cleanQuery, artistOnly = false, page = 1, limit = 30 }) {
  const safeRegex = new RegExp(escapeRegex(cleanQuery), "i");

  let upstreamFailed = false;
  const [localMusics, globalMusics] = await Promise.all([
    page === 1
      ? musicModel
          .find({
            $or: [
              { title: { $regex: safeRegex } },
              { genre: { $regex: safeRegex } },
              ...(artistOnly ? [{ artistName: { $regex: safeRegex } }] : []),
            ],
          })
          .populate("artist", "username email role")
          .limit(10)
      : Promise.resolve([]),
    (artistOnly
      ? musicApiService.searchArtistTracks(cleanQuery, limit, page)
      : musicApiService.searchGlobalTracks(cleanQuery, limit, page)
    ).catch((err) => {
      upstreamFailed = true;
      console.warn("Upstream search error fallback:", err.message);
      return [];
    }),
  ]);

  const normalizedLocal = localMusics
    .map((track) => {
      const obj = track.toObject ? track.toObject() : track;
      return {
        ...obj,
        artist: obj.artistName || obj.artist,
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
      },
    };
  }

  const deduped = dedupeTracks([...globalMusics, ...normalizedLocal]);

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
      totalResults: deduped.length,
      musics: deduped,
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
