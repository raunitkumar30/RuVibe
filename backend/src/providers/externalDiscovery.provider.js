const axios = require("axios");

async function fetchTopRecordingsForArtist(artistName, limit = 6) {
  const cleanArtist = String(artistName || "").trim();
  if (!cleanArtist) return [];

  const ua = process.env.MUSICBRAINZ_USER_AGENT || "RuVibe/1.0 (https://ruvibe.vercel.app)";
  try {
    const mbRes = await axios.get("https://musicbrainz.org/ws/2/artist", {
      params: { query: cleanArtist, fmt: "json", limit: 1 },
      headers: { "User-Agent": ua },
      timeout: 4000,
    });
    const artistMbid = mbRes.data?.artists?.[0]?.id;
    if (!artistMbid) return [];

    const lbRes = await axios.get(
      `https://api.listenbrainz.org/1/popularity/top-recordings-for-artist/${encodeURIComponent(artistMbid)}`,
      { headers: { "User-Agent": ua }, timeout: 4000 }
    );
    return Array.isArray(lbRes.data) ? lbRes.data.slice(0, limit) : [];
  } catch {
    return [];
  }
}

module.exports = {
  fetchTopRecordingsForArtist,
};
