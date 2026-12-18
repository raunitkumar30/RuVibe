const musicApiService = require("../services/musicApi.service");
const { parsePagination } = require("../utils/pagination");

async function searchPodcasts(req, res) {
  const { q } = req.query;
  const { limit } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 20 });
  try {
    const episodes = await musicApiService.searchPodcasts(q || "trending podcast", limit);
    return res.status(200).json({ episodes });
  } catch {
    return res.status(500).json({ message: "Failed to fetch podcasts" });
  }
}

module.exports = {
  searchPodcasts,
};
