import { apiClient } from "./client";

export const playbackApi = {
  async resolvePlayback(musicId, signal) {
    const { data } = await apiClient.get(`/music/playback/${encodeURIComponent(musicId)}`, {
      signal,
    });
    return data.track;
  },

  async recordPlay(musicId) {
    const { data } = await apiClient.post(`/music/${encodeURIComponent(musicId)}/play`);
    return data;
  },

  async recordSkip(musicId, reason = "user_skip") {
    const { data } = await apiClient.post(`/music/${encodeURIComponent(musicId)}/skip`, {
      reason,
    });
    return data;
  },

  async getSongRadio(musicId, signal) {
    const { data } = await apiClient.get(`/music/radio-queue/${encodeURIComponent(musicId)}`, {
      signal,
    });
    return data.tracks || [];
  },
};
