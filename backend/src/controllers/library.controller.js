const libraryService = require("../services/library.service");
const { isObjectId } = require("../utils/sanitization");

async function toggleLikeMusic(req, res) {
  const musicId = String(req.params.musicId || req.params.id || "").trim();
  if (!musicId) {
    return res.status(400).json({ message: "Music ID is required" });
  }

  try {
    const { status, body } = await libraryService.toggleLikeMusic({
      musicId,
      userId: req.user.id,
      body: req.body || {},
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error in toggleLikeMusic:", error);
    return res.status(500).json({ message: "Error updating liked songs" });
  }
}

async function getLikedMusics(req, res) {
  try {
    const { status, body } = await libraryService.getLikedMusics(req.user.id);
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error in getLikedMusics:", error);
    return res.status(500).json({ message: "Error fetching liked songs" });
  }
}

async function getListeningHistory(req, res) {
  try {
    const { status, body } = await libraryService.getListeningHistory(req.user.id);
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error fetching history:", error);
    return res.status(500).json({ message: "Failed to fetch listening history" });
  }
}

async function getLibrary(req, res) {
  const { status, body } = await libraryService.getUserLibrary(req.user.id);
  return res.status(status).json(body);
}

async function toggleSavePlaylist(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  const { status, body } = await libraryService.toggleSavePlaylist({
    id,
    userId: req.user.id,
    saved: req.body?.saved,
  });
  return res.status(status).json(body);
}

async function toggleFollowArtist(req, res) {
  const artistName = String(req.body?.artistName || "").trim().slice(0, 100);
  if (!artistName) {
    return res.status(400).json({ message: "artistName is required" });
  }

  const { status, body } = await libraryService.toggleFollowArtist({
    artistName,
    userId: req.user.id,
    followed: req.body?.followed,
  });
  return res.status(status).json(body);
}

module.exports = {
  toggleLikeMusic,
  getLikedMusics,
  getListeningHistory,
  getLibrary,
  toggleSavePlaylist,
  toggleFollowArtist,
};
