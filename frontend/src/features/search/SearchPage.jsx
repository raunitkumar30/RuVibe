import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Input } from "../../components/ui/Input";
import { TrackRow } from "../../components/cards/TrackRow";
import { ArtistCard } from "../../components/cards/ArtistCard";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useSearchCatalog } from "../../hooks/useCatalog";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";

const RECENT_KEY = "ruvibe-recent-searches";
const SUGGESTIONS = ["Arijit Singh", "Diljit Dosanjh", "Lo-Fi", "Bollywood", "Workout"];

function readRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [recentVersion, setRecentVersion] = useState(0);
  const [menuTrack, setMenuTrack] = useState(null);

  const debounced = useDebouncedValue(query.trim(), 300);
  const { data, isLoading, isError, refetch } = useSearchCatalog(debounced, 1);

  useEffect(() => {
    if (debounced.length < 2) return;
    try {
      const prev = readRecentSearches();
      const next = [debounced, ...prev.filter((item) => item !== debounced)].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, [debounced]);

  const recentSearches = useMemo(() => {
    void recentVersion;
    return readRecentSearches();
  }, [recentVersion]);

  const { data: user } = useMe();
  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const handleSelectQuery = (q) => {
    setSearchParams(q ? { q } : {}, { replace: true });
  };

  const handleClearRecent = () => {
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // Ignore storage error
    }
    setRecentVersion((v) => v + 1);
  };

  const tracks = data?.tracks || [];
  const artists = data?.artists || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Search</h1>
        <div className="mt-3 max-w-xl">
          <Input
            value={query}
            onChange={(e) => handleSelectQuery(e.target.value)}
            onClear={() => handleSelectQuery("")}
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Search songs, albums, artists..."
            aria-label="Search catalog"
          />
        </div>
      </div>

      {debounced.length < 2 ? (
        <div className="space-y-6">
          {recentSearches.length > 0 ? (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recent searches</h2>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSelectQuery(item)}
                    className="rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Suggested searches</h2>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleSelectQuery(item)}
                  className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : isLoading ? (
        <div>
          {Array.from({ length: 6 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Search failed" onRetry={refetch} />
      ) : tracks.length === 0 && artists.length === 0 ? (
        <EmptyState
          title={`No results for "${debounced}"`}
          description="Try a different song title, artist, or keyword."
        />
      ) : (
        <div className="space-y-6">
          {artists.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Artists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {artists.slice(0, 4).map((artist) => (
                  <ArtistCard
                    key={artist._id || artist.name}
                    name={artist.name || artist.username}
                    image={artist.image}
                    onClick={() =>
                      navigate(`/artists/${encodeURIComponent(artist._id || artist.name)}`)
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Songs</h2>
            <div className="border-t border-[var(--border-subtle)]">
              {tracks.map((track, idx) => {
                const active =
                  currentTrack && String(currentTrack._id) === String(track._id);
                const liked = likedSet.has(String(track._id));
                return (
                  <TrackRow
                    key={track._id}
                    index={idx + 1}
                    track={track}
                    isActive={Boolean(active)}
                    isPlaying={Boolean(active && isPlaying)}
                    isLiked={liked}
                    onPlay={(t) => handlePlayTrack(t, tracks)}
                    onToggleLike={
                      user
                        ? (t) => toggleLikeMutation.mutate({ track: t, liked: !liked })
                        : undefined
                    }
                    onMore={(t) => setMenuTrack(t)}
                  />
                );
              })}
            </div>
          </section>
        </div>
      )}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
