const playlistService = require("../services/playlist.service");
const recommendationService = require("../services/recommendation.service");
const { syncAllCuratedPlaylists, getSyncLogs } = require("../services/catalogSync.service");
const { isObjectId } = require("../utils/sanitization");

async function createPlaylist(req, res) {
  const { name, description } = req.body;
  if (!name || String(name).trim() === "") {
    return res.status(400).json({ message: "Playlist name is required" });
  }

  const playlist = await playlistService.createPlaylist({
    userId: req.user.id,
    name,
    description,
  });

  return res.status(201).json({
    message: "Playlist created successfully",
    playlist,
  });
}

async function getMyPlaylists(req, res) {
  const playlists = await playlistService.getMyPlaylists(req.user.id);
  return res.status(200).json({
    message: "Playlists fetched successfully",
    playlists,
  });
}

async function getPlaylistById(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  const { status, body } = await playlistService.getPlaylistById({ id, userId: req.user.id });
  return res.status(status).json(body);
}

async function updatePlaylist(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  const updates = {};
  if (req.body.name !== undefined) {
    const cleanName = String(req.body.name).trim().slice(0, 120);
    if (!cleanName) {
      return res.status(400).json({ message: "Playlist name cannot be empty" });
    }
    updates.name = cleanName;
  }
  if (req.body.description !== undefined) {
    updates.description = String(req.body.description).trim().slice(0, 400);
  }

  const { status, body } = await playlistService.updatePlaylist({
    id,
    userId: req.user.id,
    updates,
  });
  return res.status(status).json(body);
}

async function deletePlaylist(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  const { status, body } = await playlistService.deletePlaylist({ id, userId: req.user.id });
  return res.status(status).json(body);
}

async function addMusicToPlaylist(req, res) {
  const { id } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  try {
    const { status, body } = await playlistService.addMusicToPlaylist({
      id,
      userId: req.user.id,
      payload: req.body || {},
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Add to playlist error:", error);
    return res.status(500).json({ message: "Failed to add song to playlist" });
  }
}

async function removeMusicFromPlaylist(req, res) {
  const { id, musicId } = req.params;
  if (!isObjectId(id)) {
    return res.status(400).json({ message: "Invalid playlist ID" });
  }

  try {
    const { status, body } = await playlistService.removeMusicFromPlaylist({
      id,
      musicId,
      userId: req.user.id,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Remove from playlist error:", error);
    return res.status(500).json({ message: "Failed to remove song from playlist" });
  }
}

async function getDiscoverPlaylists(req, res) {
  const summary = req.query?.summary === "true" || req.query?.summary === "1";
  const playlists = await playlistService.getDiscoverPlaylists({ summary });
  return res.status(200).json({ playlists });
}

async function getDiscoverPlaylistBySlug(req, res) {
  const { status, body } = await playlistService.getDiscoverPlaylistBySlug(req.params.slugOrId);
  return res.status(status).json(body);
}

async function syncCuratedPlaylists(_req, res) {
  try {
    const synced = await syncAllCuratedPlaylists();
    return res.status(200).json({ message: "Curated playlists synced", synced });
  } catch (err) {
    return res.status(503).json({ message: err.message || "Curated sync failed" });
  }
}

async function getCuratedSyncLogs(req, res) {
  const logs = await getSyncLogs(req.query.limit);
  return res.status(200).json({ logs });
}

async function generateAiPlaylist(req, res) {
  const mood = String(req.body?.mood || "").trim();
  const genres = Array.isArray(req.body?.genres) ? req.body.genres.filter(Boolean) : [];
  const languages = Array.isArray(req.body?.languages) ? req.body.languages.filter(Boolean) : [];
  const saveToLibrary = req.body?.saveToLibrary !== false;

  if (!mood && genres.length === 0) {
    return res.status(400).json({ message: "Provide a mood or at least one genre" });
  }

  try {
    const { status, body } = await recommendationService.generateAiPlaylist({
      userId: req.user.id,
      mood,
      genres,
      languages,
      name: req.body?.name,
      saveToLibrary,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("AI playlist generation error:", error);
    return res.status(500).json({ message: "Failed to generate AI playlist" });
  }
}

async function getSavedAiMixes(req, res) {
  const playlists = await recommendationService.getSavedAiMixes(req.user.id);
  return res.status(200).json({ playlists });
}

module.exports = {
  createPlaylist,
  getMyPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addMusicToPlaylist,
  removeMusicFromPlaylist,
  getDiscoverPlaylists,
  getDiscoverPlaylistBySlug,
  syncCuratedPlaylists,
  getCuratedSyncLogs,
  generateAiPlaylist,
  getSavedAiMixes,
};
