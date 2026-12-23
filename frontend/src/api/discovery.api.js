import { apiClient } from "./client";

export const discoveryApi = {
  async getCuratedPlaylists(signalOrOpts, maybeOpts) {
    const isSignal = signalOrOpts && typeof signalOrOpts.aborted === "boolean";
    const signal = isSignal ? signalOrOpts : maybeOpts?.signal;
    const summary = isSignal ? Boolean(maybeOpts?.summary) : Boolean(signalOrOpts?.summary);
    const { data } = await apiClient.get("/playlists/discover", {
      params: summary ? { summary: "true" } : undefined,
      signal,
    });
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
