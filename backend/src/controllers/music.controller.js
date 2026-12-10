const musicModel = require("../models/music.model");
const albumModel = require("../models/album.model");
const userModel = require("../models/user.model");
const {
  uploadFile,
} = require("../services/storage.service");
const {
  getTrackMetadata,
  searchGlobalTracks,
  searchArtistTracks,
  fetchLiveTopCharts,
  fetchTopArtists,
  fetchTopAlbums,
  fetchAlbumDetails,
  searchPodcasts: fetchPodcastsFromApi,
  getRadioStations: fetchRadioStationsFromApi,
  getSongLyrics,
} = require("../services/musicApi.service");

// 1. Upload Music
async function createMusic(req, res) {
  const { title, album, genre } = req.body;
  const audioFile = req.files?.file?.[0] || req.file;
  const coverFile = req.files?.coverImage?.[0];

  if (!audioFile) {
    return res.status(400).json({ message: "Music file is required" });
  }

  if (coverFile && coverFile.size > 5 * 1024 * 1024) {
    return res.status(400).json({ message: "Cover image must be 5 MB or smaller" });
  }

  try {
    const [uploadResult, coverUploadResult, metadata] = await Promise.all([
      uploadFile(audioFile),
      coverFile ? uploadFile(coverFile) : Promise.resolve(null),
      getTrackMetadata(title),
    ]);

    const cleanTitle = String(title || "Untitled Track").trim().slice(0, 150);
    const cleanGenre = genre ? String(genre).trim().slice(0, 60) : metadata?.genre;

    const music = await musicModel.create({
      title: cleanTitle,
      artist: req.user.id,
      artistName: metadata?.artistName || undefined,
      isUploaded: true,
      album: album || metadata?.albumTitle,
      coverArt: coverUploadResult?.url || metadata?.coverArt,
      duration: metadata?.duration,
      genre: cleanGenre,
      uri: uploadResult.url,
    });

    if (album) {
      await albumModel.findByIdAndUpdate(album, {
        $push: { musics: music._id },
      });
    }

    res.status(201).json({
      message: "Music uploaded successfully",
      music: music,
    });
  } catch (error) {
    console.error("Error creating music:", error);
    res.status(500).json({ message: "Failed to upload music" });
  }
}

// 2. Create Album
async function createAlbum(req, res) {
  const { title, musics } = req.body;

  if (!title || String(title).trim() === "") {
    return res.status(400).json({ message: "Album title is required" });
  }

  const cleanTitle = String(title).trim().slice(0, 150);
  const cleanMusics = Array.isArray(musics)
    ? musics.map((id) => String(id)).slice(0, 50)
    : [];

  const album = await albumModel.create({
    title: cleanTitle,
    artist: req.user.id,
    musics: cleanMusics,
  });

  res.status(201).json({
    message: "Album created successfully",
    album: album,
  });
}

// 3. 🌟 GET ALL MUSICS: Dynamic Live Top Charts with Pagination (page, limit)
async function getAllMusics(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 15);
    const skip = (page - 1) * limit;

    const [chartSongs, localMusics] = await Promise.all([
      fetchLiveTopCharts(limit, page).catch((err) => {
        console.warn("Live chart fetch error fallback:", err.message);
        return [];
      }),
      page === 1
        ? musicModel.find({ isUploaded: true }).limit(10).populate("artist", "username email")
        : [],
    ]);

    // Verified chart songs come first; uploaded tracks follow afterwards
    const combined = chartSongs.length > 0 ? [...chartSongs, ...localMusics] : localMusics;

    const formatted = combined.map((track, i) => {
      const globalIndex = skip + i + 1;
      const playsCount = Math.max(15, Math.floor(98 - (globalIndex - 1) * 1.2));
      const obj = track.toObject ? track.toObject() : track;
      return {
        ...obj,
        artist: obj.artistName || obj.artist,
        rank: String(globalIndex).padStart(2, "0"),
        plays: obj.plays || `${playsCount}M Plays`,
      };
    });

    res.status(200).json({
      message: "All musics fetched successfully",
      page,
      limit,
      total: formatted.length,
      hasMore: chartSongs.length === limit,
      musics: formatted,
    });
  } catch (error) {
    console.error("Error in getAllMusics:", error);
    res.status(500).json({ message: "Error fetching music tracks" });
  }
}

// 4. 🌟 GET TOP ARTISTS: Infinite Dynamic Artists with Search & Pagination (page, limit, q)
async function getTopArtists(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 18);
    const q = req.query.q || "";

    const result = await fetchTopArtists(page, limit, q);
    return res.status(200).json({
      message: "Top artists fetched successfully",
      page,
      limit,
      artists: result.artists,
      hasMore: result.hasMore,
      total: result.total,
    });
  } catch (error) {
    console.error("Error fetching top artists:", error);
    return res.status(500).json({ message: "Failed to fetch top artists" });
  }
}

// 5. 🌟 GET ALL ALBUMS: Dynamic Streaming Albums + Local DB with Pagination & Search
async function getAllAlbums(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 18);
    const query = req.query.q || "";

    const [dynamicResult, localResults] = await Promise.all([
      fetchTopAlbums(page, limit, query),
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
        coverArt: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
        year: "2026",
        language: "LOCAL",
      }));

    // 3. Official studio albums stay at the top; local albums follow
    const combined = dynamicAlbums.length > 0 ? [...dynamicAlbums, ...localAlbums] : localAlbums;

    res.status(200).json({
      message: "All albums fetched successfully",
      albums: combined,
      page,
      hasMore: dynamicResult?.hasMore ?? true,
    });
  } catch (error) {
    console.error("Error fetching albums:", error);
    res.status(500).json({ message: "Failed to fetch albums" });
  }
}

// 6. 🌟 GET ALBUM BY ID: Dynamic Full Tracklist or Local DB
async function getAlbumById(req, res) {
  const albumId = req.params.albumId;

  // If dynamic album (starts with album_ or has custom alphanumeric ID)
  if (String(albumId).startsWith("album_") || !String(albumId).match(/^[0-9a-fA-F]{24}$/)) {
    const dynamicAlbum = await fetchAlbumDetails(albumId);
    if (dynamicAlbum) {
      return res.status(200).json({
        message: "Dynamic album fetched successfully",
        album: dynamicAlbum,
      });
    }
  }

  // Local MongoDB Album lookup
  try {
    const album = await albumModel
      .findById(albumId)
      .populate("artist", "username email")
      .populate("musics", "title uri duration coverArt");

    if (album) {
      return res.status(200).json({
        message: "Album fetched successfully",
        album: album,
      });
    }
  } catch (err) {
    console.warn("MongoDB album lookup error:", err.message);
  }

  // Fallback to dynamic lookup if not found in Mongo
  const fallbackAlbum = await fetchAlbumDetails(albumId);
  if (fallbackAlbum) {
    return res.status(200).json({
      message: "Dynamic album fetched successfully",
      album: fallbackAlbum,
    });
  }

  res.status(404).json({ message: "Album not found" });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeTrackKey(track) {
  const rawTitle = String(track?.title || "")
    .toLowerCase()
    .replace(/\s*[\(\[]\s*(?:from|feat\.?|ft\.?|ost|motion picture)[^\)\]]*[\)\]]/gi, "")
    .replace(/\s*-\s*single$/i, "")
    .replace(/[^a-z0-9\u0900-\u097f]+/gi, " ")
    .trim();

  // Group same song across different albums/compilations even if artist order swaps
  const durBucket = track?.duration ? Math.round(Number(track.duration) / 3) : 0;
  return `${rawTitle}::${durBucket}`;
}

function dedupeTracks(tracks) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const unique = [];

  for (const track of tracks) {
    const id = track?._id ? String(track._id) : null;
    if (id && seenIds.has(id)) continue;

    const key = normalizeTrackKey(track);
    if (key !== "::" && seenKeys.has(key)) continue;

    if (id) seenIds.add(id);
    if (key !== "::") seenKeys.add(key);
    unique.push(track);
  }

  return unique;
}

// 7. Search Music
async function searchMusic(req, res) {
  const { q } = req.query;

  if (!q || String(q).trim() === "") {
    return res.status(400).json({ message: "Search query 'q' parameter is required" });
  }

  const cleanQuery = String(q).trim().slice(0, 100);
  const artistOnly = req.query.artistOnly === "true" || req.query.artistOnly === "1";
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 30));
  const safeRegex = new RegExp(escapeRegex(cleanQuery), "i");

  try {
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
      artistOnly
        ? searchArtistTracks(cleanQuery, limit, page)
        : searchGlobalTracks(cleanQuery, limit, page),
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

    const deduped = dedupeTracks([...globalMusics, ...normalizedLocal]);

    return res.status(200).json({
      message: "Search completed successfully",
      page,
      limit,
      hasMore: globalMusics.length >= limit,
      totalResults: deduped.length,
      musics: deduped,
    });
  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ message: "Error searching music" });
  }
}

// 8. Search Podcasts
async function searchPodcasts(req, res) {
  const { q } = req.query;
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 20));
  try {
    const episodes = await fetchPodcastsFromApi(q || "trending podcast", limit);
    return res.status(200).json({ episodes });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch podcasts" });
  }
}

// 9. Get Live Radio Stations
async function getRadioStations(req, res) {
  const { q } = req.query;
  const limit = Math.min(15, Math.max(1, parseInt(req.query.limit, 10) || 15));
  try {
    const stations = await fetchRadioStationsFromApi(q || "hits", limit);
    return res.status(200).json({ stations });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch radio stations" });
  }
}

// 10. Get Song Lyrics
async function getLyrics(req, res) {
  const { artist, title } = req.query;
  if (!artist || !title) {
    return res.status(400).json({ message: "artist and title query parameters are required" });
  }

  try {
    const lyrics = await getSongLyrics(artist, title);
    return res.status(200).json({ lyrics });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch lyrics" });
  }
}

// 11. Toggle Like Music (With robust param detection & Mongoose markModified)
async function toggleLikeMusic(req, res) {
  const musicId = req.params.musicId || req.params.id;
  const userId = req.user.id;

  if (!musicId) {
    return res.status(400).json({ message: "Music ID is required" });
  }

  try {
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!Array.isArray(user.likedSongs)) {
      user.likedSongs = [];
    }

    const isAlreadyLiked = user.likedSongs.some(
      (song) => (song?._id ? String(song._id) : String(song)) === String(musicId)
    );

    if (isAlreadyLiked) {
      user.likedSongs = user.likedSongs.filter(
        (song) => (song?._id ? String(song._id) : String(song)) !== String(musicId)
      );
      user.markModified("likedSongs"); // Crucial for Mongoose Mixed array persistence
      await user.save();
      return res.status(200).json({
        message: "Removed from liked songs",
        isLiked: false,
      });
    } else {
      const raw = req.body.song || req.body;
      const songDetails = raw && (raw.title || raw.uri) ? {
        _id: String(raw._id || musicId),
        title: String(raw.title || "Unknown Title").slice(0, 200),
        uri: String(raw.uri || "").slice(0, 500),
        coverArt: String(raw.coverArt || "").slice(0, 500),
        duration: Number(raw.duration) || 0,
        genre: String(raw.genre || "Pop").slice(0, 50),
        artist: typeof raw.artist === "object"
          ? String(raw.artist?.username || raw.artist?.name || "Artist").slice(0, 100)
          : String(raw.artist || "Artist").slice(0, 100),
      } : { _id: String(musicId) };

      user.likedSongs.unshift(songDetails); // Add to beginning so newest like is at the top
      user.markModified("likedSongs"); // Crucial for Mongoose Mixed array persistence
      await user.save();
      return res.status(200).json({
        message: "Added to liked songs",
        isLiked: true,
      });
    }
  } catch (error) {
    console.error("Error in toggleLikeMusic:", error);
    return res.status(500).json({ message: "Error updating liked songs" });
  }
}

// 12. Get Liked Musics
async function getLikedMusics(req, res) {
  const userId = req.user.id;

  try {
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const songs = Array.isArray(user.likedSongs) ? user.likedSongs : [];
    return res.status(200).json({
      likedSongs: songs,
      musics: songs,
    });
  } catch (error) {
    console.error("Error in getLikedMusics:", error);
    return res.status(500).json({ message: "Error fetching liked songs" });
  }
}

// 13. 🌟 Get ONLY Tracks Uploaded by the Logged-in Artist (from MongoDB)
async function getMyUploads(req, res) {
  try {
    const musics = await musicModel
      .find({ artist: req.user.id, isUploaded: true })
      .populate("artist", "username email role")
      .sort({ createdAt: -1 });

    const formatted = musics.map((track, i) => {
      const obj = track.toObject ? track.toObject() : track;
      return {
        ...obj,
        artist: obj.artistName || obj.artist,
        rank: String(i + 1).padStart(2, "0"),
        plays: obj.plays || "Uploaded Track",
      };
    });

    return res.status(200).json({
      message: "Artist uploaded tracks fetched successfully",
      total: formatted.length,
      musics: formatted,
    });
  } catch (error) {
    console.error("Error in getMyUploads:", error);
    return res.status(500).json({ message: "Error fetching uploaded tracks" });
  }
}

// 14. Update Artist's Own Uploaded Track
async function updateMyMusic(req, res) {
  try {
    const { musicId } = req.params;
    const { title, genre } = req.body;

    const music = await musicModel.findById(musicId);
    if (!music) {
      return res.status(404).json({ message: "Track not found" });
    }

    if (!music.artist || music.artist.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own uploaded tracks" });
    }

    if (title !== undefined) {
      const cleanTitle = String(title).trim().slice(0, 150);
      if (!cleanTitle) {
        return res.status(400).json({ message: "Track title cannot be empty" });
      }
      music.title = cleanTitle;
    }

    if (genre !== undefined) {
      music.genre = String(genre).trim().slice(0, 60);
    }

    await music.save();
    await music.populate("artist", "username email role");

    return res.status(200).json({
      message: "Track updated successfully",
      music,
    });
  } catch (error) {
    console.error("Error updating music:", error);
    return res.status(500).json({ message: "Failed to update track" });
  }
}

// 15. Delete Artist's Own Uploaded Track
async function deleteMyMusic(req, res) {
  try {
    const { musicId } = req.params;
    const music = await musicModel.findById(musicId);

    if (!music) {
      return res.status(404).json({ message: "Track not found" });
    }

    if (!music.artist || music.artist.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own uploaded tracks" });
    }

    await musicModel.findByIdAndDelete(music._id);
    await albumModel.updateMany({ musics: music._id }, { $pull: { musics: music._id } });

    return res.status(200).json({
      message: "Track deleted successfully",
      musicId: music._id,
    });
  } catch (error) {
    console.error("Error deleting music:", error);
    return res.status(500).json({ message: "Failed to delete track" });
  }
}

module.exports = {
  createMusic,
  createAlbum,
  getAllMusics,
  getAllAlbums,
  getAlbumById,
  searchMusic,
  searchPodcasts,
  getRadioStations,
  getLyrics,
  toggleLikeMusic,
  getLikedMusics,
  getTopArtists,
  getMyUploads,
  updateMyMusic,
  deleteMyMusic,
};
