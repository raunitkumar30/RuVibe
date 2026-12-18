const cacheService = require("./cache.service");
const { CatalogUnavailableError, createRequestBudget } = require("../utils/retry");
const jiosaavnProvider = require("../providers/jiosaavn.provider");
const itunesProvider = require("../providers/itunes.provider");
const radioBrowserProvider = require("../providers/radioBrowser.provider");
const lyricsProvider = require("../providers/lyrics.provider");
const externalDiscoveryProvider = require("../providers/externalDiscovery.provider");

async function getTrackMetadata(trackTitle) {
  return jiosaavnProvider.getTrackMetadata(trackTitle);
}

async function searchGlobalTracks(query, limit = 15, page = 1) {
  if (!query || query.trim() === "") return [];

  const cacheKey = `global:${query.trim().toLowerCase()}:${limit}:${page}`;
  const cached = cacheService.getCached(cacheKey);
  if (cached) return cached;

  const budget = createRequestBudget();
  let upstreamAttempted = false;
  let upstreamFailed = false;

  if (process.env.JIOSAAVN_API_URL) {
    upstreamAttempted = true;
    try {
      const { tracks } = await jiosaavnProvider.searchTracks(query, limit, page, budget);
      if (tracks.length > 0) {
        cacheService.setCached(cacheKey, tracks);
        return tracks;
      }
    } catch (error) {
      upstreamFailed = true;
      console.error("JioSaavn search error:", error.message);
    }
  }

  if (process.env.ITUNES_API_URL && !budget.isExpired()) {
    upstreamAttempted = true;
    try {
      const { tracks } = await itunesProvider.searchPreviewTracks(query, limit, page, budget);
      cacheService.setCached(cacheKey, tracks);
      return tracks;
    } catch (error) {
      upstreamFailed = true;
      console.error("iTunes fallback error:", error.message);
    }
  }

  if (upstreamAttempted && upstreamFailed) {
    throw new CatalogUnavailableError("All music search providers failed");
  }
  return [];
}

async function searchArtistTracks(artistName, limit = 30, page = 1) {
  if (!artistName || artistName.trim() === "") return [];

  const cleanArtist = artistName.trim();
  let matched = await jiosaavnProvider.searchArtistTracks(cleanArtist, limit, page);

  if (matched.length === 0) {
    matched = await itunesProvider.searchArtistPreviewTracks(cleanArtist, limit, page);
  }

  return matched.slice(0, limit);
}

async function fetchLiveTopCharts(limit = 15, page = 1) {
  const liveSlice = await jiosaavnProvider.fetchLiveTopCharts(limit, page);
  if (liveSlice && liveSlice.length > 0) return liveSlice;
  return apiFacade.searchGlobalTracks("Top Hits", limit, page);
}

async function fetchTopArtists(page = 1, limit = 12, query = "") {
  return jiosaavnProvider.fetchTopArtists(page, limit, query);
}

async function fetchTopAlbums(page = 1, limit = 18, query = "") {
  return jiosaavnProvider.fetchTopAlbums(page, limit, query);
}

async function fetchAlbumDetails(albumId) {
  return jiosaavnProvider.fetchAlbumDetails(albumId);
}

async function searchPodcasts(query = "trending podcast", limit = 20) {
  return itunesProvider.searchPodcasts(query, limit);
}

async function getRadioStations(query = "hits", limit = 15) {
  return radioBrowserProvider.getRadioStations(query, limit);
}

async function getSongLyrics(artist, title) {
  return lyricsProvider.getSongLyrics(artist, title);
}

async function getTrackById(trackId) {
  return jiosaavnProvider.getTrackById(trackId);
}

async function getSimilarTracks(artist, title, limit = 15) {
  const cleanArtist = String(artist || "").trim();
  const cleanTitle = String(title || "").trim();
  if (!cleanArtist && !cleanTitle) return [];

  if (cleanArtist) {
    const topRecs = await externalDiscoveryProvider.fetchTopRecordingsForArtist(cleanArtist, 6);
    if (topRecs.length > 0) {
      const matched = await Promise.all(
        topRecs.map(async (item) => {
          const found = await apiFacade
            .searchGlobalTracks(`${item.recording_name} ${item.artist_name || cleanArtist}`, 1, 1)
            .catch(() => []);
          return found?.[0] || null;
        })
      );
      const valid = matched.filter(Boolean);
      if (valid.length > 0) return valid;
    }
  }

  return apiFacade.searchGlobalTracks(cleanArtist || cleanTitle, limit, 1).catch(() => []);
}

const apiFacade = {
  getTrackMetadata,
  searchGlobalTracks,
  searchArtistTracks,
  fetchLiveTopCharts,
  fetchTopArtists,
  fetchTopAlbums,
  fetchAlbumDetails,
  searchPodcasts,
  getRadioStations,
  getSongLyrics,
  CatalogUnavailableError,
  getTrackById,
  getSimilarTracks,
};

module.exports = apiFacade;
