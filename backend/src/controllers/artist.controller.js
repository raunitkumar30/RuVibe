const musicCatalogService = require("../services/musicCatalog.service");
const artistStudioService = require("../services/artistStudio.service");
const { parsePagination } = require("../utils/pagination");

async function getTopArtists(req, res) {
  try {
    const { page, limit } = parsePagination(req.query, { defaultLimit: 18 });
    const q = req.query.q || "";
    const body = await musicCatalogService.getTopArtists({ page, limit, q });
    return res.status(200).json(body);
  } catch (error) {
    console.error("Error fetching top artists:", error);
    return res.status(error.statusCode || 503).json({
      message: "Artists catalog temporarily unavailable. Please retry.",
      catalogStatus: "unavailable",
      artists: [],
      hasMore: false,
      total: 0,
    });
  }
}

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
    const music = await artistStudioService.createMusic({
      userId: req.user.id,
      title,
      album,
      genre,
      audioFile,
      coverFile,
    });
    return res.status(201).json({
      message: "Music uploaded successfully",
      music,
    });
  } catch (error) {
    console.error("Error creating music:", error);
    return res.status(500).json({ message: "Failed to upload music" });
  }
}

async function getMyUploads(req, res) {
  try {
    const formatted = await artistStudioService.getMyUploads(req.user.id);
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

async function updateMyMusic(req, res) {
  try {
    const { status, body } = await artistStudioService.updateMyMusic({
      musicId: req.params.musicId,
      userId: req.user.id,
      title: req.body.title,
      genre: req.body.genre,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error updating music:", error);
    return res.status(500).json({ message: "Failed to update track" });
  }
}

async function deleteMyMusic(req, res) {
  try {
    const { status, body } = await artistStudioService.deleteMyMusic({
      musicId: req.params.musicId,
      userId: req.user.id,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error deleting music:", error);
    return res.status(500).json({ message: "Failed to delete track" });
  }
}

async function getArtistAnalytics(req, res) {
  try {
    const body = await artistStudioService.getArtistAnalytics(req.user.id);
    return res.status(200).json(body);
  } catch (error) {
    console.error("Artist analytics error:", error);
    return res.status(500).json({ message: "Failed to fetch artist analytics" });
  }
}

module.exports = {
  getTopArtists,
  createMusic,
  getMyUploads,
  updateMyMusic,
  deleteMyMusic,
  getArtistAnalytics,
};
