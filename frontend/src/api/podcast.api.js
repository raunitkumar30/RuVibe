import { apiClient } from "./client";

export const podcastApi = {
  async searchPodcasts(q = "trending podcast", limit = 20, signal) {
    const { data } = await apiClient.get("/music/podcasts", {
      params: { q, limit },
      signal,
    });
    return data.episodes || [];
  },
};
