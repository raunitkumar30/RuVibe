import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { libraryApi } from "../api/library.api";
import { queryKeys } from "../constants/queryKeys";
import { normalizeTrack } from "../utils/normalizeTrack";
import { useMe } from "./useAuth";

export function useLikedSongs() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: queryKeys.library.liked(),
    queryFn: async ({ signal }) => {
      const songs = await libraryApi.getLikedSongs(signal);
      return songs.map(normalizeTrack).filter(Boolean);
    },
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000,
  });
}

export function useToggleLike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ track, liked }) =>
      libraryApi.toggleLike(track._id, {
        liked,
        title: track.title,
        artist: track.artist,
        uri: track.uri,
        coverArt: track.coverArt,
        duration: track.duration,
        genre: track.genre,
        source: track.source,
        providerTrackId: track.providerTrackId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.library.liked() });
    },
  });
}

export function useHistory() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: queryKeys.library.history(),
    queryFn: async ({ signal }) => {
      const items = await libraryApi.getHistory(signal);
      return items.map(normalizeTrack).filter(Boolean);
    },
    enabled: Boolean(user),
    staleTime: 60 * 1000,
  });
}
