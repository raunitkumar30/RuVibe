import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Clock, Search, X } from "lucide-react";
import { TrackRow } from "../../components/cards/TrackRow";
import { ArtistCard } from "../../components/cards/ArtistCard";
import { MediaCard } from "../../components/cards/MediaCard";
import { Button } from "../../components/ui/Button";
import { MediaCardSkeleton, TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useInfiniteSearchCatalog } from "../../hooks/useCatalog";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import { useUiStore } from "../../stores/ui.store";
import {
  SUGGESTED_SEARCHES,
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
} from "../../utils/recentSearches";

const SEARCH_FILTERS = [
  { id: "all", label: "All" },
  { id: "songs", label: "Songs" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const debounced = useDebouncedValue(query.trim(), 300);

  const [filterState, setFilterState] = useState({ query: "", filter: "all" });
  const activeFilter = filterState.query === debounced ? filterState.filter : "all";
  const [, setRecentVersion] = useState(0);
  const recent = getRecentSearches();
  const [menuTrack, setMenuTrack] = useState(null);

  const setMobileSearchActive = useUiStore((s) => s.setMobileSearchActive);
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();

  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteSearchCatalog(debounced);

  const tracks = useMemo(() => {
    const pages = data?.pages || [];
    const seen = new Set();
    const list = [];
    for (const page of pages) {
      for (const track of page?.tracks || []) {
        const key = String(track._id || "");
        if (key && seen.has(key)) continue;
        if (key) seen.add(key);
        list.push(track);
      }
    }
    return list;
  }, [data]);

  const firstPage = data?.pages?.[0];
  const artists = firstPage?.artists || [];
  const albums = firstPage?.albums || [];
  const playlists = firstPage?.playlists || [];

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const handleSelectChip = (term) => {
    const clean = String(term || "").trim();
    if (!clean) {
      setSearchParams({});
      return;
    }
    addRecentSearch(clean);
    setRecentVersion((v) => v + 1);
    setSearchParams({ q: clean });
  };

  const totalMatches = tracks.length + artists.length + albums.length + playlists.length;
  const showSongs = activeFilter === "all" || activeFilter === "songs";
  const showArtists = activeFilter === "all" || activeFilter === "artists";
  const showAlbums = activeFilter === "all" || activeFilter === "albums";
  const showPlaylists = activeFilter === "all" || activeFilter === "playlists";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {debounced.length >= 2 ? `Results for "${debounced}"` : "Search"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {debounced.length >= 2
              ? "Songs, artists, albums, and playlists across RuVibe"
              : "Use the search bar above to find songs, artists, albums, and playlists."}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setMobileSearchActive(true)}
          className="md:hidden"
        >
          <Search className="h-4 w-4" />
          Search catalog
        </Button>
      </div>

      {debounced.length < 2 ? (
        <div className="space-y-6">
          {recent.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent searches
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearRecentSearches();
                    setRecentVersion((v) => v + 1);
                  }}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((item) => (
                  <div
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] pl-3 pr-1.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChip(item)}
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      {item}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item} from recent searches`}
                      onClick={() => {
                        removeRecentSearch(item);
                        setRecentVersion((v) => v + 1);
                      }}
                      className="rounded-full p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Suggested searches
            </h2>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SEARCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleSelectChip(item)}
                  className="rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MediaCardSkeleton key={i} />
            ))}
          </div>
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <TrackRowSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Search failed"
          message="We could not complete your search right now."
          onRetry={refetch}
        />
      ) : totalMatches === 0 ? (
        <EmptyState
          icon={Search}
          title={`No results for "${debounced}"`}
          description="Try another artist, song title, album, or playlist name."
        />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Search result filters">
            {SEARCH_FILTERS.map((filter) => {
              const isSelected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilterState({ query: debounced, filter: filter.id })}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {showArtists && artists.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Artists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {artists.map((artist) => (
                  <ArtistCard
                    key={artist.id || artist._id || artist.name}
                    name={artist.name}
                    image={artist.avatar || artist.thumbnail}
                    onClick={() => {
                      const idOrName = artist.id || artist._id || artist.name;
                      const nameParam = artist.name
                        ? `?name=${encodeURIComponent(artist.name)}`
                        : "";
                      navigate(`/artists/${encodeURIComponent(idOrName)}${nameParam}`, {
                        state: { artist },
                      });
                    }}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {showAlbums && albums.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Albums</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {albums.map((album) => (
                  <MediaCard
                    key={album._id}
                    title={album.title}
                    subtitle={
                      album.artistName || album.artist?.username || album.year || "Album"
                    }
                    coverArt={album.coverArt || album.thumbnail}
                    onClick={() => navigate(`/albums/${encodeURIComponent(album._id)}`)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {showPlaylists && playlists.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Playlists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {playlists.map((playlist) => (
                  <MediaCard
                    key={playlist._id}
                    title={playlist.name}
                    subtitle={`Playlist · ${playlist.trackCount || 0} tracks`}
                    coverArt={playlist.coverArt}
                    coverImages={playlist.coverImages}
                    onClick={() =>
                      navigate(`/playlists/${encodeURIComponent(playlist.slug || playlist._id)}`)
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}

          {showSongs ? (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Songs</h2>
              {tracks.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No songs matched &ldquo;{debounced}&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-muted)]">
                  {tracks.map((track, idx) => {
                    const isLiked = likedSet.has(String(track._id));
                    return (
                      <TrackRow
                        key={track._id}
                        index={idx + 1}
                        track={track}
                        isActive={currentTrack?._id === track._id}
                        isPlaying={isPlaying}
                        isLiked={isLiked}
                        onPlay={() => handlePlayTrack(track, tracks)}
                        onToggleLike={(t) =>
                          toggleLikeMutation.mutate({ track: t, liked: !isLiked })
                        }
                        onMore={() => setMenuTrack(track)}
                      />
                    );
                  })}
                </div>
              )}

              {hasNextPage ? (
                <div className="flex justify-center pt-3">
                  <Button
                    variant="outline"
                    onClick={() => fetchNextPage()}
                    loading={isFetchingNextPage}
                  >
                    Load more songs
                  </Button>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      )}

      <TrackContextMenuModal
        track={menuTrack}
        open={Boolean(menuTrack)}
        onClose={() => setMenuTrack(null)}
      />
    </div>
  );
}
