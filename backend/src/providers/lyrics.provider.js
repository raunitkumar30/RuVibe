const axios = require("axios");

async function getSongLyrics(artist, title) {
  const apiUrl = process.env.LYRICS_API_URL;
  if (!artist || !title || !apiUrl) return null;
  try {
    const res = await axios.get(
      `${apiUrl}/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`,
      { timeout: 5000 }
    );
    return res.data?.lyrics || null;
  } catch {
    return null;
  }
}

module.exports = {
  getSongLyrics,
};
