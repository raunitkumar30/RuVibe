import { useQuery } from "@tanstack/react-query";
import { discoveryApi } from "../api/discovery.api";
import { queryKeys } from "../constants/queryKeys";
import { normalizeTrack } from "../utils/normalizeTrack";

function normalizePlaylist(playlist) {
  if (!playlist) return null;
  return {
    ...playlist,
    musics: Array.isArray(playlist.musics)
      ? playlist.musics.map(normalizeTrack).filter(Boolean)
      : [],
  };
}

export function useCuratedPlaylists({ summary = false } = {}) {
  return useQuery({
    queryKey: summary
      ? [...queryKeys.discovery.curated(), "summary"]
      : queryKeys.discovery.curated(),
    queryFn: async ({ signal }) => {
      const lists = await discoveryApi.getCuratedPlaylists({ summary }, { signal });
      return lists.map(normalizePlaylist).filter(Boolean);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCuratedPlaylist(slugOrId) {
  return useQuery({
    queryKey: queryKeys.discovery.curatedDetail(slugOrId),
    queryFn: async ({ signal }) => {
      const playlist = await discoveryApi.getCuratedPlaylistBySlug(slugOrId, signal);
      return normalizePlaylist(playlist);
    },
    enabled: Boolean(slugOrId),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePersonalizedMixes(enabled = false) {
  return useQuery({
    queryKey: queryKeys.discovery.mixes(),
    queryFn: async ({ signal }) => {
      const mixes = await discoveryApi.getPersonalizedMixes(signal);
      return mixes.map(normalizePlaylist).filter(Boolean);
    },
    enabled: Boolean(enabled),
    staleTime: 5 * 60 * 1000,
  });
}
