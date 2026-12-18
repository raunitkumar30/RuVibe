const musicCatalogService = require("../services/musicCatalog.service");
const artistStudioService = require("../services/artistStudio.service");
const { parsePagination } = require("../utils/pagination");

async function createAlbum(req, res) {
  const { title, musics } = req.body;

  if (!title || String(title).trim() === "") {
    return res.status(400).json({ message: "Album title is required" });
  }

  const album = await artistStudioService.createAlbum({
    userId: req.user.id,
    title,
    musics,
  });

  return res.status(201).json({
    message: "Album created successfully",
    album,
  });
}

async function getAllAlbums(req, res) {
  try {
    const { page, limit } = parsePagination(req.query, { defaultLimit: 18 });
    const query = req.query.q || "";
    const { status, body } = await musicCatalogService.getAllAlbums({ page, limit, query });
    return res.status(status).json(body);
  } catch (error) {
    console.error("Error fetching albums:", error);
    return res.status(500).json({ message: "Failed to fetch albums" });
  }
}

async function getAlbumById(req, res) {
  const { status, body } = await musicCatalogService.getAlbumById(req.params.albumId);
  return res.status(status).json(body);
}

module.exports = {
  createAlbum,
  getAllAlbums,
  getAlbumById,
};
