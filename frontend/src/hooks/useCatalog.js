import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { catalogApi } from "../api/catalog.api";
import { queryKeys } from "../constants/queryKeys";
import { normalizeTrack } from "../utils/normalizeTrack";

export function useCharts({ page = 1, limit = 15, language = "" } = {}) {
  return useQuery({
    queryKey: queryKeys.catalog.charts({ page, limit, language }),
    queryFn: async ({ signal }) => {
      const data = await catalogApi.getCharts({ page, limit, language }, signal);
      const rawTracks = data.musics || data.tracks || [];
      return {
        tracks: rawTracks.map(normalizeTrack).filter(Boolean),
        hasMore: Boolean(data.hasMore),
        catalogStatus: data.catalogStatus || "ok",
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}

function normalizeSearchResponse(data) {
  const rawTracks = data.musics || data.tracks || data.results || [];
  return {
    tracks: rawTracks.map(normalizeTrack).filter(Boolean),
    artists: Array.isArray(data.artists) ? data.artists : [],
    albums: Array.isArray(data.albums) ? data.albums : [],
    playlists: Array.isArray(data.playlists) ? data.playlists : [],
    hasMore: Boolean(data.hasMore),
  };
}

export function useSearchCatalog(query, page = 1) {
  const clean = String(query || "").trim();
  return useQuery({
    queryKey: queryKeys.catalog.search(clean, { page }),
    queryFn: async ({ signal }) => {
      const data = await catalogApi.search(clean, { page, limit: 20 }, signal);
      return normalizeSearchResponse(data);
    },
    enabled: clean.length >= 2,
    staleTime: 2 * 60 * 1000,
  });
}

export function useInfiniteSearchCatalog(query) {
  const clean = String(query || "").trim();
  const queryClient = useQueryClient();

  return useInfiniteQuery({
    queryKey: queryKeys.catalog.search(clean, { mode: "infinite" }),
    initialPageParam: 1,
    initialData: () => {
      if (clean.length < 2) return undefined;
      const cachedPage1 = queryClient.getQueryData(
        queryKeys.catalog.search(clean, { page: 1 })
      );
      if (!cachedPage1) return undefined;
      return {
        pages: [cachedPage1],
        pageParams: [1],
      };
    },
    queryFn: async ({ pageParam = 1, signal }) => {
      const data = await catalogApi.search(clean, { page: pageParam, limit: 20 }, signal);
      const normalized = normalizeSearchResponse(data);
      if (pageParam === 1) {
        queryClient.setQueryData(queryKeys.catalog.search(clean, { page: 1 }), normalized);
      }
      return normalized;
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage?.hasMore ? allPages.length + 1 : undefined,
    enabled: clean.length >= 2,
    staleTime: 2 * 60 * 1000,
  });
}

export function useTopArtists() {
  return useQuery({
    queryKey: queryKeys.catalog.artists(),
    queryFn: ({ signal }) => catalogApi.getTopArtists(signal),
    staleTime: 10 * 60 * 1000,
  });
}

export function useAlbums() {
  return useQuery({
    queryKey: queryKeys.catalog.albums(),
    queryFn: ({ signal }) => catalogApi.getAlbums(signal),
    staleTime: 10 * 60 * 1000,
  });
}

export function useAlbum(albumId) {
  return useQuery({
    queryKey: queryKeys.catalog.album(albumId),
    queryFn: async ({ signal }) => {
      const album = await catalogApi.getAlbumById(albumId, signal);
      return album
        ? {
            ...album,
            musics: Array.isArray(album.musics)
              ? album.musics.map(normalizeTrack).filter(Boolean)
              : [],
          }
        : null;
    },
    enabled: Boolean(albumId),
    staleTime: 10 * 60 * 1000,
  });
}
