const axios = require("axios");
const { fetchWithBudget } = require("../utils/retry");
const { matchesArtistName } = require("./jiosaavn.provider");

const DEFAULT_ART =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

function getItunesUrl() {
  return process.env.ITUNES_API_URL;
}

async function searchPreviewTracks(query, limit = 15, page = 1, budget) {
  const apiUrl = getItunesUrl();
  if (!apiUrl || budget.isExpired()) return { attempted: false, tracks: [] };

  const itunesRes = await fetchWithBudget(
    apiUrl,
    { term: query, entity: "song", limit, offset: (page - 1) * limit },
    5000,
    budget,
    "itunes"
  );

  const tracks = (itunesRes.data?.results || [])
    .filter((item) => item.previewUrl)
    .map((item) => {
      const art = item.artworkUrl100
        ? item.artworkUrl100.replace("100x100bb", "600x600bb")
        : DEFAULT_ART;
      return {
        _id: `itunes_${item.trackId}`,
        source: "itunes",
        providerTrackId: String(item.trackId),
        playbackType: "preview",
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName || "Single",
        thumbnail: art,
        coverArt: art,
        uri: item.previewUrl,
        duration: 30,
        genre: item.primaryGenreName || "Music",
        isExternal: true,
        isPreview: true,
      };
    });

  return { attempted: true, tracks };
}

async function searchArtistPreviewTracks(cleanArtist, limit = 30, page = 1) {
  const apiUrl = getItunesUrl();
  if (!apiUrl) return [];

  try {
    const itunesRes = await axios.get(apiUrl, {
      params: {
        term: cleanArtist,
        entity: "song",
        attribute: "artistTerm",
        limit,
        offset: (page - 1) * limit,
      },
      timeout: 5000,
    });

    return (itunesRes.data?.results || [])
      .filter((item) => item.previewUrl && matchesArtistName(item.artistName, cleanArtist))
      .map((item) => ({
        _id: `itunes_${item.trackId}`,
        source: "itunes",
        providerTrackId: String(item.trackId),
        playbackType: "preview",
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName || "Single",
        coverArt: item.artworkUrl100
          ? item.artworkUrl100.replace("100x100bb", "600x600bb")
          : "https://via.placeholder.com/600",
        uri: item.previewUrl,
        duration: 30,
        isPreview: true,
        genre: item.primaryGenreName || "Music",
        isExternal: true,
      }));
  } catch {
    return [];
  }
}

async function searchPodcasts(query = "trending podcast", limit = 20) {
  const apiUrl = getItunesUrl();
  if (!apiUrl) return [];
  const searchTerm =
    !query || query.trim() === "" || query.toLowerCase() === "trending"
      ? "trending podcast"
      : query.trim();

  try {
    const response = await axios.get(apiUrl, {
      params: {
        term: searchTerm,
        entity: "podcastEpisode",
        limit,
      },
      timeout: 6000,
    });

    const episodes = response.data?.results || [];

    return episodes.map((ep) => ({
      _id: `pod_${ep.trackId}`,
      title: ep.trackName,
      showTitle: ep.collectionName,
      artist: ep.artistName || ep.collectionName,
      album: "Podcast Episode",
      coverArt:
        ep.artworkUrl600 ||
        ep.artworkUrl160 ||
        "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=80",
      uri: ep.episodeUrl,
      duration: ep.trackTimeMillis ? Math.round(ep.trackTimeMillis / 1000) : 3600,
      releaseDate: ep.releaseDate ? new Date(ep.releaseDate).toLocaleDateString() : "Recent",
      description: ep.description || "Tune in to this full podcast episode.",
      isPodcast: true,
    }));
  } catch (error) {
    console.error("Podcast fetch error:", error.message);
    return [];
  }
}

async function lookupPreview(id) {
  if (!getItunesUrl() || !/^\d+$/.test(id)) return null;
  const url = new URL("/lookup", getItunesUrl());
  const { data } = await axios.get(url.href, { params: { id }, timeout: 5000 });
  const item = data?.results?.find((row) => String(row.trackId) === id);
  if (!item?.previewUrl) return null;
  return {
    _id: `itunes_${id}`, source: "itunes", providerTrackId: id,
    title: item.trackName, artist: item.artistName, album: item.collectionName,
    coverArt: item.artworkUrl100, uri: item.previewUrl, duration: 30,
    isPreview: true, playbackType: "preview", isPlayable: true,
  };
}

module.exports = {
  lookupPreview,
  searchPreviewTracks,
  searchArtistPreviewTracks,
  searchPodcasts,
};
