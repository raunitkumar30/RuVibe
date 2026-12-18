import { useMemo, useState } from "react";
import { History, Play } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useHistory, useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { usePlayTrack } from "../../hooks/usePlayTrack";

export function RecentPage() {
  const { data: history = [], isLoading, isError, refetch } = useHistory();
  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const [menuTrack, setMenuTrack] = useState(null);

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Recent</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Tracks you listened to recently</p>
        </div>

        <Button
          disabled={history.length === 0}
          onClick={() => history[0] && handlePlayTrack(history[0], history)}
        >
          <Play className="h-4 w-4 fill-current" />
          Play recent
        </Button>
      </div>

      {isLoading ? (
        <div>
          {Array.from({ length: 6 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Could not load listening history" onRetry={refetch} />
      ) : history.length === 0 ? (
        <EmptyState
          icon={<History className="h-8 w-8" />}
          title="No listening history yet"
          description="Play any song on RuVibe and it will appear here."
        />
      ) : (
        <div className="border-t border-[var(--border-subtle)]">
          {history.map((track, idx) => {
            const active =
              currentTrack && String(currentTrack._id) === String(track._id);
            const liked = likedSet.has(String(track._id));
            return (
              <TrackRow
                key={`${track._id}_${idx}`}
                index={idx + 1}
                track={track}
                isActive={Boolean(active)}
                isPlaying={Boolean(active && isPlaying)}
                isLiked={liked}
                onPlay={(t) => handlePlayTrack(t, history)}
                onToggleLike={(t) => toggleLikeMutation.mutate({ track: t, liked: !liked })}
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
