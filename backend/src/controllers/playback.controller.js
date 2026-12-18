const playbackService = require("../services/playback.service");

async function getPlayback(req, res) {
  const id = String(req.params.musicId || "").trim();
  if (!id) return res.status(400).json({ message: "Track ID is required" });

  try {
    const { status, body } = await playbackService.resolvePlayback(id);
    return res.status(status).json(body);
  } catch {
    return res.status(503).json({
      message: "Playback provider temporarily unavailable",
      isPlayable: false,
    });
  }
}

async function recordPlay(req, res) {
  const musicId = String(req.params.musicId || "").trim();
  if (!musicId) {
    return res.status(400).json({ message: "Music ID is required" });
  }

  try {
    const { status, body } = await playbackService.recordPlay({
      musicId,
      userId: req.user.id,
      rawBody: req.body || {},
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error recording play:", error);
    return res.status(500).json({ message: "Failed to record play" });
  }
}

async function recordSkip(req, res) {
  const musicId = String(req.params.musicId || "").trim();
  if (!musicId) {
    return res.status(400).json({ message: "Music ID is required" });
  }

  try {
    const { status, body } = await playbackService.recordSkip({
      musicId,
      reason: req.body?.reason,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error recording skip:", error);
    return res.status(500).json({ message: "Failed to record skip" });
  }
}

module.exports = {
  getPlayback,
  recordPlay,
  recordSkip,
};
