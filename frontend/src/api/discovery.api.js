import { apiClient } from "./client";

export const discoveryApi = {
  async getCuratedPlaylists(signal) {
    const { data } = await apiClient.get("/playlists/discover", { signal });
    return data.playlists || [];
  },

  async getCuratedPlaylistBySlug(slugOrId, signal) {
    const { data } = await apiClient.get(`/playlists/discover/${encodeURIComponent(slugOrId)}`, {
      signal,
    });
    return data.playlist;
  },

  async getPersonalizedMixes(signal) {
    const { data } = await apiClient.get("/music/mixes", { signal });
    return data.mixes || [];
  },
};
