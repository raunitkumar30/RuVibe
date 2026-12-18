import { apiClient } from "./client";

export const radioApi = {
  async getStations(q = "hits", limit = 15, signal) {
    const { data } = await apiClient.get("/music/radio-stations", {
      params: { q, limit },
      signal,
    });
    return data.stations || [];
  },
};
