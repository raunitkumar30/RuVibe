const express = require("express");
const multer = require("multer");
const musicController = require("../controllers/music.controller");
const playbackController = require("../controllers/playback.controller");
const artistController = require("../controllers/artist.controller");
const albumController = require("../controllers/album.controller");
const libraryController = require("../controllers/library.controller");
const podcastController = require("../controllers/podcast.controller");
const radioController = require("../controllers/radio.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const asyncHandler = require("../middlewares/asyncHandler");

// 1. Secure Multer Configuration (Strict size + audio/cover image MIME filter)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB max file
  },
  fileFilter: (req, file, cb) => {
    const allowedAudioTypes = [
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/ogg",
      "audio/m4a",
      "audio/aac",
      "audio/x-m4a",
      "audio/mp4",
    ];
    const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
    const mime = file.mimetype.toLowerCase();

    if (file.fieldname === "coverImage") {
      if (allowedImageTypes.includes(mime)) {
        return cb(null, true);
      }
      return cb(
        new Error("Invalid cover image type. Only JPG, PNG, and WEBP are permitted."),
        false
      );
    }

    if (allowedAudioTypes.includes(mime)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid file type. Only audio formats (MP3, WAV, AAC, M4A, OGG) are permitted."
        ),
        false
      );
    }
  },
});

const router = express.Router();

// Public Endpoints
router.get("/", asyncHandler(musicController.getAllMusics));
router.get("/top-artists", asyncHandler(artistController.getTopArtists));
router.get("/search", authMiddleware.optionalAuth, asyncHandler(musicController.searchMusic));
router.get("/podcasts", asyncHandler(podcastController.searchPodcasts));
router.get("/radio-stations", asyncHandler(radioController.getRadioStations));
router.get("/lyrics", asyncHandler(musicController.getLyrics));
router.get("/albums", asyncHandler(albumController.getAllAlbums));
router.get("/albums/:albumId", asyncHandler(albumController.getAlbumById));
router.get("/playback/:musicId", asyncHandler(playbackController.getPlayback));
router.get("/radio-queue/:musicId", asyncHandler(musicController.getSongRadioQueue));

// Protected Endpoints (Specific routes defined before parameterized wildcards)
router.get("/liked", authMiddleware.authUser, asyncHandler(libraryController.getLikedMusics));
router.get("/history", authMiddleware.authUser, asyncHandler(libraryController.getListeningHistory));
router.get("/mixes", authMiddleware.authUser, asyncHandler(musicController.getPersonalizedMixes));
router.get("/analytics", authMiddleware.authArtist, asyncHandler(artistController.getArtistAnalytics));
router.get("/my-uploads", authMiddleware.authUser, asyncHandler(artistController.getMyUploads));
router.post(
  "/upload",
  authMiddleware.authArtist,
  upload.fields([
    { name: "file", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  asyncHandler(artistController.createMusic)
);
router.post(
  "/create-album",
  authMiddleware.authArtist,
  asyncHandler(albumController.createAlbum)
);
router.patch("/:musicId", authMiddleware.authArtist, asyncHandler(artistController.updateMyMusic));
router.delete("/:musicId", authMiddleware.authArtist, asyncHandler(artistController.deleteMyMusic));
router.post("/:musicId/like", authMiddleware.authUser, asyncHandler(libraryController.toggleLikeMusic));
router.post("/:musicId/play", authMiddleware.authUser, asyncHandler(playbackController.recordPlay));
router.post("/:musicId/skip", authMiddleware.authUser, asyncHandler(playbackController.recordSkip));

module.exports = router;
