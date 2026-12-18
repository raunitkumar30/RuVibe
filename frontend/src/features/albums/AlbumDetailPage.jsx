import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Disc3, Play } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import { useAlbum } from "../../hooks/useCatalog";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";

export function AlbumDetailPage() {
  const { id } = useParams();
  const { data: user } = useMe();
  const { data: album, isLoading, isError, refetch } = useAlbum(id);
  const { data: likedSongs = [] } = useLikedSongs();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();
  const [menuTrack, setMenuTrack] = useState(null);

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-[12px] bg-[var(--bg-surface-hover)]" />
        {Array.from({ length: 5 }).map((_, i) => (
          <TrackRowSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError || !album) {
    return <ErrorState title="Album not found" onRetry={refetch} />;
  }

  const tracks = album.musics || [];
  const artistLabel = album.artistName || album.artist?.username || "Artist";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6 sm:flex-row sm:items-end">
        {album.coverArt || tracks[0]?.coverArt ? (
          <img
            src={album.coverArt || tracks[0]?.coverArt}
            alt={album.title}
            className="h-36 w-36 shrink-0 rounded-[8px] border border-[var(--border-subtle)] object-cover"
          />
        ) : (
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-[8px] bg-[var(--bg-placeholder)] text-white">
            <Disc3 className="h-12 w-12" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <Badge variant="outline">ALBUM</Badge>
          <h1 className="truncate text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {album.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            <Link
              to={`/artists/${encodeURIComponent(album.artistId || artistLabel)}`}
              className="font-medium text-[var(--text-primary)] hover:underline"
            >
              {artistLabel}
            </Link>{" "}
            · {tracks.length} tracks
          </p>

          <div className="pt-2">
            <Button
              disabled={tracks.length === 0}
              onClick={() => tracks[0] && handlePlayTrack(tracks[0], tracks)}
            >
              <Play className="h-4 w-4 fill-current" />
              Play album
            </Button>
          </div>
        </div>
      </div>

      {tracks.length === 0 ? (
        <EmptyState title="No tracks in this album" />
      ) : (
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
      )}

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
