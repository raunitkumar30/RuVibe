import { useMemo, useState } from "react";
import { Heart, Play } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { SortFilterBar } from "../../components/ui/SortFilterBar";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { usePlayTrack } from "../../hooks/usePlayTrack";

export function FavouritesPage() {
  const { data: likedSongs = [], isLoading, isError, refetch } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const [menuTrack, setMenuTrack] = useState(null);
  const [filterBy, setFilterBy] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  const visibleTracks = useMemo(() => {
    let list = [...likedSongs];
    if (filterBy === "upload") list = list.filter((t) => t.isUploaded);
    if (sortBy === "alpha") list.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    if (sortBy === "duration") list.sort((a, b) => (a.duration || 0) - (b.duration || 0));
    return list;
  }, [likedSongs, filterBy, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-[8px] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]">
            <Heart className="h-7 w-7 fill-current" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Favourites</h1>
            <p className="text-sm text-[var(--text-secondary)]">{likedSongs.length} liked tracks</p>
          </div>
        </div>

        <Button
          disabled={visibleTracks.length === 0}
          onClick={() => visibleTracks[0] && handlePlayTrack(visibleTracks[0], visibleTracks)}
        >
          <Play className="h-4 w-4 fill-current" />
          Play all
        </Button>
      </div>

      {likedSongs.length > 0 ? (
        <SortFilterBar
          activeFilter={filterBy}
          onFilterChange={setFilterBy}
          filters={[
            { label: "All", value: "all" },
            { label: "Uploaded", value: "upload" },
          ]}
          activeSort={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { label: "Recently liked", value: "default" },
            { label: "Title (A–Z)", value: "alpha" },
            { label: "Shortest first", value: "duration" },
          ]}
        />
      ) : null}

      {isLoading ? (
        <div>
          {Array.from({ length: 6 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load favourites" onRetry={refetch} />
      ) : visibleTracks.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-8 w-8" />}
          title="No liked songs yet"
          description="Tap the heart icon on any track to save it to your favourites."
        />
      ) : (
        <div className="border-t border-[var(--border-subtle)]">
          {visibleTracks.map((track, idx) => {
            const active =
              currentTrack && String(currentTrack._id) === String(track._id);
            return (
              <TrackRow
                key={track._id}
                index={idx + 1}
                track={track}
                isActive={Boolean(active)}
                isPlaying={Boolean(active && isPlaying)}
                isLiked
                onPlay={(t) => handlePlayTrack(t, visibleTracks)}
                onToggleLike={(t) => toggleLikeMutation.mutate({ track: t, liked: false })}
                onMore={(t) => setMenuTrack(t)}
              />
            );
          })}
        </div>
      )}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
