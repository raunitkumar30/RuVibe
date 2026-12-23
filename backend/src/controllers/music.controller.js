const musicCatalogService = require("../services/musicCatalog.service");
const musicApiService = require("../services/musicApi.service");
const recommendationService = require("../services/recommendation.service");
const { parsePagination } = require("../utils/pagination");

async function getAllMusics(req, res) {
  try {
    const { page, limit } = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
    const { status, body } = await musicCatalogService.getAllMusics({ page, limit });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error in getAllMusics:", error);
    return res.status(500).json({ message: "Error fetching music tracks" });
  }
}

async function searchMusic(req, res) {
  const { q } = req.query;

  if (!q || String(q).trim() === "") {
    return res.status(400).json({ message: "Search query 'q' parameter is required" });
  }

  const cleanQuery = String(q).trim().slice(0, 100);
  const artistOnly = req.query.artistOnly === "true" || req.query.artistOnly === "1";
  const { page, limit } = parsePagination(req.query, { defaultLimit: 30, maxLimit: 50 });

  try {
    const { status, body } = await musicCatalogService.searchMusic({
      cleanQuery,
      artistOnly,
      page,
      limit,
      userId: req.user?.id || null,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ message: "Error searching music" });
  }
}

async function getLyrics(req, res) {
  const { artist, title } = req.query;
  if (!artist || !title) {
    return res.status(400).json({ message: "artist and title query parameters are required" });
  }

  try {
    const lyrics = await musicApiService.getSongLyrics(artist, title);
    return res.status(200).json({ lyrics });
  } catch {
    return res.status(500).json({ message: "Failed to fetch lyrics" });
  }
}

async function getPersonalizedMixes(req, res) {
  try {
    const { status, body } = await recommendationService.getPersonalizedMixes(req.user.id);
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error building personalized mixes:", error);
    return res.status(500).json({ message: "Failed to build personalized mixes" });
  }
}

async function getSongRadioQueue(req, res) {
  const musicId = String(req.params.musicId || "").trim();
  const { limit } = parsePagination(req.query, { defaultLimit: 15, maxLimit: 25 });
  const title = String(req.query.title || "").trim();
  const artist = String(req.query.artist || "").trim();

  try {
    const { status, body } = await musicCatalogService.getSongRadioQueue({
      musicId,
      title,
      artist,
      limit,
    });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Radio queue error:", error);
    return res.status(500).json({ message: "Failed to load radio queue" });
  }
}

module.exports = {
  getAllMusics,
  searchMusic,
  getLyrics,
  getPersonalizedMixes,
  getSongRadioQueue,
};
