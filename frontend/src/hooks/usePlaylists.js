import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { playlistApi } from "../api/playlist.api";
import { discoveryApi } from "../api/discovery.api";
import { libraryApi } from "../api/library.api";
import { queryKeys } from "../constants/queryKeys";
import { normalizeTrack } from "../utils/normalizeTrack";
import { useMe } from "./useAuth";

const isObjectId = (val) => /^[a-f0-9]{24}$/i.test(String(val || ""));

function normalizePlaylist(pl) {
  if (!pl) return null;
  return {
    ...pl,
    musics: Array.isArray(pl.musics)
      ? pl.musics.map(normalizeTrack).filter(Boolean)
      : [],
  };
}

export function useMyPlaylists() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: queryKeys.playlists.mine(),
    queryFn: async ({ signal }) => {
      const lists = await playlistApi.getMyPlaylists(signal);
      return lists.map(normalizePlaylist).filter(Boolean);
    },
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000,
  });
}

export function useLibrary() {
  const { data: user } = useMe();
  return useQuery({
    queryKey: queryKeys.library.summary(),
    queryFn: async ({ signal }) => {
      const data = await libraryApi.getLibrary(signal);
      return {
        savedPlaylists: (data.savedPlaylists || []).map(normalizePlaylist).filter(Boolean),
        followedArtists: data.followedArtists || [],
      };
    },
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000,
  });
}

export function usePlaylistDetail(idOrSlug) {
  const { data: user, isLoading: authLoading } = useMe();
  return useQuery({
    queryKey: queryKeys.playlists.detail(idOrSlug),
    queryFn: async ({ signal }) => {
      if (!isObjectId(idOrSlug) || !user) {
        const curated = await discoveryApi.getCuratedPlaylistBySlug(idOrSlug, signal);
        return normalizePlaylist(curated);
      }
      try {
        const pl = await playlistApi.getPlaylistById(idOrSlug, signal);
        return normalizePlaylist(pl);
      } catch (err) {
        if (err?.response?.status === 404 || err?.response?.status === 401) {
          const curated = await discoveryApi.getCuratedPlaylistBySlug(idOrSlug, signal);
          return normalizePlaylist(curated);
        }
        throw err;
      }
    },
    enabled: Boolean(idOrSlug) && !authLoading,
    staleTime: 2 * 60 * 1000,
  });
}

export function useCreatePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => playlistApi.createPlaylist(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
    },
  });
}

export function useUpdatePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => playlistApi.updatePlaylist(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.detail(id) });
    },
  });
}

export function useDeletePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => playlistApi.deletePlaylist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
    },
  });
}

export function useAddTrackToPlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, track }) =>
      playlistApi.addTrack(playlistId, {
        musicId: track._id,
        title: track.title,
        artist: track.artist,
        uri: track.uri,
        coverArt: track.coverArt,
        duration: track.duration,
        genre: track.genre,
        source: track.source,
        providerTrackId: track.providerTrackId,
      }),
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.detail(playlistId) });
    },
  });
}

export function useRemoveTrackFromPlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, musicId }) => playlistApi.removeTrack(playlistId, musicId),
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.mine() });
      queryClient.invalidateQueries({ queryKey: queryKeys.playlists.detail(playlistId) });
    },
  });
}

export function useToggleSavePlaylist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ playlistId, saved }) => libraryApi.toggleSavePlaylist(playlistId, saved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.library.summary() });
    },
  });
}

export function useToggleFollowArtist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ artistName, followed }) =>
      libraryApi.toggleFollowArtist(artistName, followed),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.library.summary() });
    },
  });
}
