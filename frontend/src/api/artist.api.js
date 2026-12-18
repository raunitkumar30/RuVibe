import { apiClient } from "./client";

export const artistApi = {
  async getAnalytics(signal) {
    const { data } = await apiClient.get("/music/analytics", { signal });
    return data;
  },

  async getMyUploads(signal) {
    const { data } = await apiClient.get("/music/my-uploads", { signal });
    return data.musics || [];
  },

  async uploadTrack(formData) {
    const { data } = await apiClient.post("/music/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    });
    return data.music;
  },

  async createAlbum(payload) {
    const { data } = await apiClient.post("/music/create-album", payload);
    return data.album;
  },

  async updateTrack(musicId, payload) {
    const { data } = await apiClient.patch(`/music/${encodeURIComponent(musicId)}`, payload);
    return data.music;
  },

  async deleteTrack(musicId) {
    const { data } = await apiClient.delete(`/music/${encodeURIComponent(musicId)}`);
    return data;
  },
};
