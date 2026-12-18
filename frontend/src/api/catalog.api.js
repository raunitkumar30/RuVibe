import { apiClient } from "./client";

export const catalogApi = {
  async getCharts({ page = 1, limit = 15, language } = {}, signal) {
    const { data } = await apiClient.get("/music", {
      params: { page, limit, ...(language ? { language } : {}) },
      signal,
    });
    return data;
  },

  async search(query, { page = 1, limit = 20 } = {}, signal) {
    const { data } = await apiClient.get("/music/search", {
      params: { q: query, page, limit },
      signal,
    });
    return data;
  },

  async getTopArtists(signal) {
    const { data } = await apiClient.get("/music/top-artists", { signal });
    return data.artists || [];
  },

  async getAlbums(signal) {
    const { data } = await apiClient.get("/music/albums", { signal });
    return data.albums || [];
  },

  async getAlbumById(albumId, signal) {
    const { data } = await apiClient.get(`/music/albums/${encodeURIComponent(albumId)}`, {
      signal,
    });
    return data.album;
  },

  async getLyrics(params, signal) {
    const { data } = await apiClient.get("/music/lyrics", { params, signal });
    return data;
  },
};
