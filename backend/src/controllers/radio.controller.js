const musicApiService = require("../services/musicApi.service");
const { parsePagination } = require("../utils/pagination");

async function getRadioStations(req, res) {
  const { q } = req.query;
  const { limit } = parsePagination(req.query, { defaultLimit: 15, maxLimit: 15 });
  try {
    const stations = await musicApiService.getRadioStations(q || "hits", limit);
    return res.status(200).json({ stations });
  } catch {
    return res.status(500).json({ message: "Failed to fetch radio stations" });
  }
}

module.exports = {
  getRadioStations,
};
