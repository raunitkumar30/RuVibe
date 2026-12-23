import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Disc3,
  ListMusic,
  Music,
  Play,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useSearchCatalog } from "../../hooks/useCatalog";
import { usePlayTrack } from "../../hooks/usePlayTrack";
import { useUiStore } from "../../stores/ui.store";
import {
  SUGGESTED_SEARCHES,
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
} from "../../utils/recentSearches";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

export function SearchDropdown({
  open,
  query,
  onClose,
  onSelectQuery,
  activeIndex,
  actionsRef,
  isMobile = false,
}) {
  const navigate = useNavigate();
  const setMobileSearchActive = useUiStore((s) => s.setMobileSearchActive);
  const { handlePlayTrack } = usePlayTrack();

  const clean = String(query || "").trim();
  const debounced = useDebouncedValue(clean, 300);
  const isSearching = clean.length >= 2;
  const { data, isLoading } = useSearchCatalog(isSearching ? debounced : "", 1);

  const [recentVersion, setRecentVersion] = useState(0);
  const recent = useMemo(
    () => (open ? getRecentSearches() : []),
    [open, recentVersion]
  );

  const songs = useMemo(() => (data?.tracks || []).slice(0, 5), [data?.tracks]);
  const artists = useMemo(() => (data?.artists || []).slice(0, 3), [data?.artists]);
  const albums = useMemo(() => (data?.albums || []).slice(0, 3), [data?.albums]);
  const playlists = useMemo(() => (data?.playlists || []).slice(0, 3), [data?.playlists]);

  const topResult = useMemo(() => {
    if (!isSearching || debounced.length < 2) return null;
    const qLower = debounced.toLowerCase();

    const exactArtist = artists.find((a) => String(a.name || "").toLowerCase() === qLower);
    if (exactArtist) return { type: "artist", item: exactArtist };

    const exactPlaylist = playlists.find((p) => String(p.name || "").toLowerCase() === qLower);
    if (exactPlaylist) return { type: "playlist", item: exactPlaylist };

    const exactAlbum = albums.find((a) => String(a.title || "").toLowerCase() === qLower);
    if (exactAlbum) return { type: "album", item: exactAlbum };

    if (songs[0]) return { type: "song", item: songs[0] };
    if (artists[0]) return { type: "artist", item: artists[0] };
    if (albums[0]) return { type: "album", item: albums[0] };
    if (playlists[0]) return { type: "playlist", item: playlists[0] };
    return null;
  }, [isSearching, debounced, songs, artists, albums, playlists]);

  const finishAndClose = useCallback(
    (searchText) => {
      if (searchText && searchText.trim().length >= 2) {
        addRecentSearch(searchText);
        setRecentVersion((v) => v + 1);
      }
      setMobileSearchActive(false);
      onClose?.();
    },
    [onClose, setMobileSearchActive]
  );

  const handleOpenSearchPage = useCallback(
    (term) => {
      const q = String(term || clean).trim();
      if (!q) return;
      addRecentSearch(q);
      setRecentVersion((v) => v + 1);
      onSelectQuery?.(q);
      setMobileSearchActive(false);
      onClose?.();
      navigate(`/search?q=${encodeURIComponent(q)}`);
    },
    [clean, navigate, onClose, onSelectQuery, setMobileSearchActive]
  );

  const handlePlaySong = useCallback(
    (track) => {
      finishAndClose(clean || track.title);
      handlePlayTrack(track, data?.tracks || songs);
    },
    [clean, data?.tracks, finishAndClose, handlePlayTrack, songs]
  );

  const handleOpenArtist = useCallback(
    (artist) => {
      finishAndClose(clean || artist.name);
      const idOrName = artist.id || artist._id || artist.name;
      const nameParam = artist.name ? `?name=${encodeURIComponent(artist.name)}` : "";
      navigate(`/artists/${encodeURIComponent(idOrName)}${nameParam}`, {
        state: { artist },
      });
    },
    [clean, finishAndClose, navigate]
  );

  const handleOpenAlbum = useCallback(
    (album) => {
      finishAndClose(clean || album.title);
      navigate(`/albums/${encodeURIComponent(album._id)}`);
    },
    [clean, finishAndClose, navigate]
  );

  const handleOpenPlaylist = useCallback(
    (playlist) => {
      finishAndClose(clean || playlist.name);
      navigate(`/playlists/${encodeURIComponent(playlist.slug || playlist._id)}`);
    },
    [clean, finishAndClose, navigate]
  );

  // Flat list of keyboard-selectable actions
  const actionList = useMemo(() => {
    if (!open) return [];
    const actions = [];

    if (!isSearching) {
      recent.forEach((term) => {
        actions.push({
          key: `recent:${term}`,
          run: () => handleOpenSearchPage(term),
        });
      });
      SUGGESTED_SEARCHES.forEach((term) => {
        actions.push({
          key: `suggest:${term}`,
          run: () => handleOpenSearchPage(term),
        });
      });
      return actions;
    }

    if (topResult) {
      actions.push({
        key: `top:${topResult.type}`,
        run: () => {
          if (topResult.type === "song") handlePlaySong(topResult.item);
          else if (topResult.type === "artist") handleOpenArtist(topResult.item);
          else if (topResult.type === "album") handleOpenAlbum(topResult.item);
          else if (topResult.type === "playlist") handleOpenPlaylist(topResult.item);
        },
      });
    }

    songs.forEach((track) => {
      actions.push({
        key: `song:${track._id}`,
        run: () => handlePlaySong(track),
      });
    });

    artists.forEach((artist) => {
      actions.push({
        key: `artist:${artist.id || artist.name}`,
        run: () => handleOpenArtist(artist),
      });
    });

    albums.forEach((album) => {
      actions.push({
        key: `album:${album._id}`,
        run: () => handleOpenAlbum(album),
      });
    });

    playlists.forEach((pl) => {
      actions.push({
        key: `playlist:${pl._id}`,
        run: () => handleOpenPlaylist(pl),
      });
    });

    actions.push({
      key: "see-all",
      run: () => handleOpenSearchPage(clean),
    });

    return actions;
  }, [
    open,
    isSearching,
    recent,
    topResult,
    songs,
    artists,
    albums,
    playlists,
    clean,
    handleOpenSearchPage,
    handlePlaySong,
    handleOpenArtist,
    handleOpenAlbum,
    handleOpenPlaylist,
  ]);

  useEffect(() => {
    if (actionsRef) {
      actionsRef.current = actionList;
    }
  }, [actionList, actionsRef]);

  if (!open) return null;

  let cursor = 0;
  const nextIdx = () => cursor++;

  const containerClass = isMobile
    ? "fixed inset-x-3 top-[76px] z-50 max-h-[calc(100dvh-160px)] overflow-y-auto rounded-[10px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-2 shadow-xl"
    : "absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-y-auto rounded-[10px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-2 shadow-xl";

  return (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className={containerClass}
      onMouseDown={(e) => e.preventDefault()}
    >
      {!isSearching ? (
        <div className="space-y-3 p-1">
          {recent.length > 0 ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between px-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent searches
                </span>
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
              <div className="space-y-0.5">
                {recent.map((term) => {
                  const idx = nextIdx();
                  const isActive = activeIndex === idx;
                  return (
                    <div
                      key={term}
                      role="option"
                      aria-selected={isActive}
                      className={`flex items-center justify-between rounded-[8px] px-2 py-1.5 ${
                        isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSearchPage(term)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-sm text-[var(--text-primary)]"
                      >
                        <Clock className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        <span className="truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${term} from recent searches`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecentSearch(term);
                          setRecentVersion((v) => v + 1);
                        }}
                        className="ml-2 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 px-2">
              <Sparkles className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Popular searches
              </span>
            </div>
            <div className="space-y-0.5">
              {SUGGESTED_SEARCHES.map((term) => {
                const idx = nextIdx();
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={term}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => handleOpenSearchPage(term)}
                    className={`flex w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left text-sm text-[var(--text-primary)] ${
                      isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                    }`}
                  >
                    <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">{term}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : isLoading || clean !== debounced ? (
        <div className="space-y-2 p-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-[8px] px-2 py-1.5"
            >
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-[5px] bg-[var(--bg-skeleton)]" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-[var(--bg-skeleton)]" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-[var(--bg-skeleton)]" />
              </div>
            </div>
          ))}
        </div>
      ) : !topResult && songs.length === 0 && artists.length === 0 && albums.length === 0 && playlists.length === 0 ? (
        <div className="p-4 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No quick matches for &ldquo;{clean}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => handleOpenSearchPage(clean)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            Search all results
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-3 p-1">
          {topResult ? (
            <div>
              <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Top result
              </p>
              {(() => {
                const idx = nextIdx();
                const isActive = activeIndex === idx;
                const { type, item } = topResult;
                const title = item.title || item.name;
                const subtitle =
                  type === "song"
                    ? `Song · ${item.artist}`
                    : type === "artist"
                    ? "Artist"
                    : type === "album"
                    ? `Album · ${item.artistName || item.artist?.username || "Artist"}`
                    : `Playlist · ${item.trackCount || 0} tracks`;
                const img =
                  item.coverArt || item.avatar || item.thumbnail || FALLBACK_COVER;
                const onSelect = () => {
                  if (type === "song") handlePlaySong(item);
                  else if (type === "artist") handleOpenArtist(item);
                  else if (type === "album") handleOpenAlbum(item);
                  else handleOpenPlaylist(item);
                };
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={onSelect}
                    className={`flex w-full items-center gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-2 text-left transition-colors ${
                      isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                    }`}
                  >
                    <img
                      src={img}
                      alt={title}
                      className={`h-11 w-11 shrink-0 object-cover ${
                        type === "artist" ? "rounded-full" : "rounded-[6px]"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {title}
                      </p>
                      <p className="truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
                    </div>
                    {type === "song" ? (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)]">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                    ) : null}
                  </button>
                );
              })()}
            </div>
          ) : null}

          {songs.length > 0 ? (
            <div>
              <p className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Music className="h-3 w-3" />
                Songs
              </p>
              <div className="space-y-0.5">
                {songs.map((track) => {
                  const idx = nextIdx();
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={track._id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handlePlaySong(track)}
                      className={`flex w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left ${
                        isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <img
                        src={track.coverArt || FALLBACK_COVER}
                        alt={track.title}
                        className="h-9 w-9 shrink-0 rounded-[5px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {track.artist}
                        </p>
                      </div>
                      <Play className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {artists.length > 0 ? (
            <div>
              <p className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <User className="h-3 w-3" />
                Artists
              </p>
              <div className="space-y-0.5">
                {artists.map((artist) => {
                  const idx = nextIdx();
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={artist.id || artist.name}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleOpenArtist(artist)}
                      className={`flex w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left ${
                        isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <img
                        src={artist.avatar || artist.thumbnail || FALLBACK_COVER}
                        alt={artist.name}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {artist.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">Artist</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {albums.length > 0 ? (
            <div>
              <p className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Disc3 className="h-3 w-3" />
                Albums
              </p>
              <div className="space-y-0.5">
                {albums.map((album) => {
                  const idx = nextIdx();
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={album._id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleOpenAlbum(album)}
                      className={`flex w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left ${
                        isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <img
                        src={album.coverArt || album.thumbnail || FALLBACK_COVER}
                        alt={album.title}
                        className="h-9 w-9 shrink-0 rounded-[5px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {album.title}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {album.artistName || album.artist?.username || "Album"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {playlists.length > 0 ? (
            <div>
              <p className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <ListMusic className="h-3 w-3" />
                Playlists
              </p>
              <div className="space-y-0.5">
                {playlists.map((playlist) => {
                  const idx = nextIdx();
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={playlist._id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleOpenPlaylist(playlist)}
                      className={`flex w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left ${
                        isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                      }`}
                    >
                      <img
                        src={playlist.coverArt || playlist.coverImages?.[0] || FALLBACK_COVER}
                        alt={playlist.name}
                        className="h-9 w-9 shrink-0 rounded-[5px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {playlist.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          Playlist · {playlist.trackCount || 0} tracks
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {(() => {
            const idx = nextIdx();
            const isActive = activeIndex === idx;
            return (
              <button
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleOpenSearchPage(clean)}
                className={`flex w-full items-center justify-between rounded-[8px] border-t border-[var(--border-muted)] px-2 py-2 text-left text-xs font-semibold text-[var(--text-primary)] ${
                  isActive ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                <span>See all results for &ldquo;{clean}&rdquo;</span>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            );
          })()}
        </div>
      )}
    </div>
  );
}
