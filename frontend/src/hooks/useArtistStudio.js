import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { artistApi } from "../api/artist.api";
import { queryKeys } from "../constants/queryKeys";

export const ARTIST_QUERY_KEYS = {
  analytics: ["artist", "analytics"],
  uploads: ["artist", "uploads"],
};

export function useArtistAnalytics() {
  return useQuery({
    queryKey: ARTIST_QUERY_KEYS.analytics,
    queryFn: ({ signal }) => artistApi.getAnalytics(signal),
    staleTime: 60 * 1000,
  });
}

export function useMyUploads() {
  return useQuery({
    queryKey: ARTIST_QUERY_KEYS.uploads,
    queryFn: ({ signal }) => artistApi.getMyUploads(signal),
    staleTime: 60 * 1000,
  });
}

export function useArtistStudioMutations() {
  const queryClient = useQueryClient();

  const invalidateStudio = () => {
    queryClient.invalidateQueries({ queryKey: ARTIST_QUERY_KEYS.analytics });
    queryClient.invalidateQueries({ queryKey: ARTIST_QUERY_KEYS.uploads });
    queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
  };

  const uploadMutation = useMutation({
    mutationFn: (formData) => artistApi.uploadTrack(formData),
    onSuccess: invalidateStudio,
  });

  const createAlbumMutation = useMutation({
    mutationFn: (payload) => artistApi.createAlbum(payload),
    onSuccess: invalidateStudio,
  });

  const updateTrackMutation = useMutation({
    mutationFn: ({ id, payload }) => artistApi.updateTrack(id, payload),
    onSuccess: invalidateStudio,
  });

  const deleteTrackMutation = useMutation({
    mutationFn: (id) => artistApi.deleteTrack(id),
    onSuccess: invalidateStudio,
  });

  return {
    uploadMutation,
    createAlbumMutation,
    updateTrackMutation,
    deleteTrackMutation,
  };
}
