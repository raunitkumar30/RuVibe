const axios = require("axios");

async function getRadioStations(query = "hits", limit = 15) {
  const apiUrl = process.env.RADIO_BROWSER_API_URL;
  if (!apiUrl) return [];
  try {
    const response = await axios.get(apiUrl, {
      params: {
        name: query,
        limit,
        order: "votes",
        reverse: "true",
        hidebroken: "true",
      },
      timeout: 6000,
    });

    const stations = response.data || [];

    return stations
      .filter((st) => st.url_resolved && st.url_resolved.startsWith("http"))
      .map((st) => ({
        _id: `radio_${st.stationuuid}`,
        title: st.name || "Live Radio",
        artist: st.tags ? st.tags.split(",").slice(0, 2).join(" • ") : "Live Stream",
        album: st.country || "Worldwide",
        coverArt:
          st.favicon && st.favicon.startsWith("http")
            ? st.favicon
            : "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=500&auto=format&fit=crop&q=80",
        uri: st.url_resolved,
        duration: 0,
        genre: (st.tags ? st.tags.split(",")[0] : "Live Radio").toUpperCase(),
        isRadio: true,
      }));
  } catch (error) {
    console.error("Radio stations fetch error:", error.message);
    return [];
  }
}

module.exports = {
  getRadioStations,
};
