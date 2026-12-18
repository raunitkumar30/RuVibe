import { apiClient } from "./client";

export const playlistApi = {
  async getMyPlaylists(signal) {
    const { data } = await apiClient.get("/playlists", { signal });
    return data.playlists || [];
  },

  async getPlaylistById(id, signal) {
    const { data } = await apiClient.get(`/playlists/${encodeURIComponent(id)}`, { signal });
    return data.playlist;
  },

  async createPlaylist(payload) {
    const { data } = await apiClient.post("/playlists", payload);
    return data.playlist;
  },

  async updatePlaylist(id, payload) {
    const { data } = await apiClient.patch(`/playlists/${encodeURIComponent(id)}`, payload);
    return data.playlist;
  },

  async deletePlaylist(id) {
    const { data } = await apiClient.delete(`/playlists/${encodeURIComponent(id)}`);
    return data;
  },

  async addTrack(playlistId, trackPayload) {
    const { data } = await apiClient.post(
      `/playlists/${encodeURIComponent(playlistId)}/add`,
      trackPayload
    );
    return data.playlist;
  },

  async removeTrack(playlistId, musicId) {
    const { data } = await apiClient.delete(
      `/playlists/${encodeURIComponent(playlistId)}/remove/${encodeURIComponent(musicId)}`
    );
    return data;
  },
};
