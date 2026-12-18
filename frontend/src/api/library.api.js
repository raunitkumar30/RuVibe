import { apiClient } from "./client";

export const libraryApi = {
  async getLibrary(signal) {
    const { data } = await apiClient.get("/playlists/library", { signal });
    return data;
  },

  async toggleSavePlaylist(playlistId, saved) {
    const { data } = await apiClient.post(
      `/playlists/library/save/${encodeURIComponent(playlistId)}`,
      typeof saved === "boolean" ? { saved } : {}
    );
    return data;
  },

  async toggleFollowArtist(artistName, followed) {
    const { data } = await apiClient.post("/playlists/library/follow-artist", {
      artistName,
      ...(typeof followed === "boolean" ? { followed } : {}),
    });
    return data;
  },

  async getLikedSongs(signal) {
    const { data } = await apiClient.get("/music/liked", { signal });
    return data.likedSongs || [];
  },

  async toggleLike(musicId, payload) {
    const { data } = await apiClient.post(
      `/music/${encodeURIComponent(musicId)}/like`,
      payload
    );
    return data;
  },

  async getHistory(signal) {
    const { data } = await apiClient.get("/music/history", { signal });
    return data.history || [];
  },
};
