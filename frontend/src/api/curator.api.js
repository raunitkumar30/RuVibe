import { apiClient } from "./client";

export const curatorApi = {
  async generatePlaylist(payload) {
    const { data } = await apiClient.post("/playlists/ai-generate", payload);
    return data;
  },

  async getSavedAiMixes(signal) {
    const { data } = await apiClient.get("/playlists/ai-mixes", { signal });
    return data.playlists || [];
  },
};
