const express = require("express");
const playlistController = require("../controllers/playlist.controller");
const libraryController = require("../controllers/library.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const asyncHandler = require("../middlewares/asyncHandler");

const router = express.Router();

// Public Curated Playlists (Spotify-style)
router.get("/discover", asyncHandler(playlistController.getDiscoverPlaylists));
router.get("/discover/:slugOrId", asyncHandler(playlistController.getDiscoverPlaylistBySlug));
router.post("/sync", asyncHandler(playlistController.syncCuratedPlaylists));
router.get("/sync-logs", asyncHandler(playlistController.getCuratedSyncLogs));

// User Library (Saved Curated Playlists & Followed Artists)
router.get("/library", authMiddleware.authUser, asyncHandler(libraryController.getLibrary));
router.post("/library/save/:id", authMiddleware.authUser, asyncHandler(libraryController.toggleSavePlaylist));
router.post("/library/follow-artist", authMiddleware.authUser, asyncHandler(libraryController.toggleFollowArtist));

// AI Curator / Saved AI Mixes
router.post("/ai-generate", authMiddleware.authUser, asyncHandler(playlistController.generateAiPlaylist));
router.get("/ai-mixes", authMiddleware.authUser, asyncHandler(playlistController.getSavedAiMixes));

// User Playlists CRUD
router.post("/", authMiddleware.authUser, asyncHandler(playlistController.createPlaylist));
router.get("/", authMiddleware.authUser, asyncHandler(playlistController.getMyPlaylists));
router.get("/:id", authMiddleware.authUser, asyncHandler(playlistController.getPlaylistById));
router.patch("/:id", authMiddleware.authUser, asyncHandler(playlistController.updatePlaylist));
router.delete("/:id", authMiddleware.authUser, asyncHandler(playlistController.deletePlaylist));
router.post("/:id/add", authMiddleware.authUser, asyncHandler(playlistController.addMusicToPlaylist));
router.delete("/:id/remove/:musicId", authMiddleware.authUser, asyncHandler(playlistController.removeMusicFromPlaylist));

module.exports = router;
