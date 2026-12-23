import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bookmark, BookmarkCheck, Edit3, ListMusic, Play, Share2, Shuffle, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { CoverCollage } from "../../components/ui/CoverCollage";
import { Modal } from "../../components/ui/Modal";
import { usePlayerStore } from "../../stores/player.store";
import { TrackRow } from "../../components/cards/TrackRow";
import { TrackRowSkeleton } from "../../components/feedback/Skeleton";
import { EmptyState } from "../../components/feedback/EmptyState";
import { ErrorState } from "../../components/feedback/ErrorState";
import { TrackContextMenuModal } from "../../components/shared/TrackContextMenuModal";
import {
  useDeletePlaylist,
  useLibrary,
  usePlaylistDetail,
  useRemoveTrackFromPlaylist,
  useToggleSavePlaylist,
  useUpdatePlaylist,
} from "../../hooks/usePlaylists";
import { useLikedSongs, useToggleLike } from "../../hooks/useLibraryActions";
import { useMe } from "../../hooks/useAuth";
import { usePlayTrack } from "../../hooks/usePlayTrack";

export function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: user } = useMe();

  const { data: playlist, isLoading, isError, refetch } = usePlaylistDetail(id);
  const { data: libraryData } = useLibrary();
  const { data: likedSongs = [] } = useLikedSongs();

  const toggleSaveMutation = useToggleSavePlaylist();
  const updateMutation = useUpdatePlaylist();
  const deleteMutation = useDeletePlaylist();
  const removeTrackMutation = useRemoveTrackFromPlaylist();
  const toggleLikeMutation = useToggleLike();
  const { currentTrack, isPlaying, handlePlayTrack } = usePlayTrack();

  const [menuTrack, setMenuTrack] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const likedSet = useMemo(
    () => new Set(likedSongs.map((s) => String(s._id))),
    [likedSongs]
  );

  const isSaved = useMemo(() => {
    if (!playlist?._id || !libraryData?.savedPlaylists) return false;
    return libraryData.savedPlaylists.some(
      (p) => String(p._id) === String(playlist._id)
    );
  }, [libraryData, playlist]);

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

  if (isError || !playlist) {
    return <ErrorState title="Playlist not found" onRetry={refetch} />;
  }

  const tracks = playlist.musics || [];
  const playableTracks = tracks.filter((t) => t.isPlayable !== false);
  const coverImages = playlist.coverImages || tracks.map((t) => t.coverArt).filter(Boolean);
  const isOwner =
    Boolean(user && !playlist.isSystem) &&
    String(playlist.user?._id || playlist.user) === String(user._id);

  const handleShufflePlay = () => {
    if (playableTracks.length === 0) return;
    if (!usePlayerStore.getState().isShuffle) {
      usePlayerStore.getState().toggleShuffle();
    }
    const randomTrack = playableTracks[Math.floor(Math.random() * playableTracks.length)];
    handlePlayTrack(randomTrack, playableTracks);
  };

  const handleOpenEdit = () => {
    setEditName(playlist.name || "");
    setEditDesc(playlist.description || "");
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await updateMutation.mutateAsync({
      id: playlist._id,
      payload: { name: editName.trim(), description: editDesc.trim() },
    });
    setEditOpen(false);
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(playlist._id);
    navigate("/playlists", { replace: true });
  };

  return (
    <div className="space-y-6">
      {/* Header card matching Excalidraw monochrome banner */}
      <div className="flex flex-col gap-5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-6 sm:flex-row sm:items-end">
        {playlist.coverArt || coverImages.length > 0 ? (
          <div className="h-36 w-36 shrink-0 overflow-hidden rounded-[8px] border border-[var(--border-subtle)]">
            <CoverCollage
              coverArt={playlist.coverArt}
              images={coverImages}
              alt={playlist.name}
            />
          </div>
        ) : (
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-[8px] bg-[var(--bg-placeholder)] text-white">
            <ListMusic className="h-12 w-12" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <Badge variant={playlist.isSystem ? "ink" : "outline"}>
            {playlist.isSystem ? "CURATED PLAYLIST" : "PLAYLIST"}
          </Badge>
          <h1 className="truncate text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {playlist.name}
          </h1>
          {playlist.description ? (
            <p className="text-sm text-[var(--text-secondary)]">{playlist.description}</p>
          ) : null}
          <p className="text-xs text-[var(--text-muted)]">{tracks.length} tracks</p>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button
              disabled={playableTracks.length === 0}
              onClick={() => playableTracks[0] && handlePlayTrack(playableTracks[0], playableTracks)}
            >
              <Play className="h-4 w-4 fill-current" />
              Play all
            </Button>

            <Button
              variant="secondary"
              disabled={playableTracks.length === 0}
              onClick={handleShufflePlay}
            >
              <Shuffle className="h-4 w-4" />
              Shuffle
            </Button>

            {user && playlist.isSystem ? (
              <Button
                variant="secondary"
                loading={toggleSaveMutation.isPending}
                onClick={() =>
                  toggleSaveMutation.mutate({
                    playlistId: playlist._id,
                    saved: !isSaved,
                  })
                }
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Save to library
                  </>
                )}
              </Button>
            ) : null}

            {isOwner ? (
              <>
                <Button variant="secondary" onClick={handleOpenEdit}>
                  <Edit3 className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  loading={deleteMutation.isPending}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : null}

            <Button
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard?.writeText?.(window.location.href).catch(() => {});
                setCopiedShare(true);
              }}
            >
              <Share2 className="h-4 w-4" />
              {copiedShare ? "Copied" : "Share"}
            </Button>
          </div>
        </div>
      </div>

      {/* Tracklist */}
      {tracks.length === 0 ? (
        <EmptyState
          title="This playlist has no tracks yet"
          description="Use the ... menu on any song to add tracks to this playlist."
        />
      ) : (
        <div className="border-t border-[var(--border-subtle)]">
          {tracks.map((track, idx) => {
            const active =
              currentTrack && String(currentTrack._id) === String(track._id);
            const liked = likedSet.has(String(track._id));
            return (
              <div key={`${track._id}_${idx}`} className="flex items-center">
                <div className="min-w-0 flex-1">
                  <TrackRow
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
                </div>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() =>
                      removeTrackMutation.mutate({
                        playlistId: playlist._id,
                        musicId: track._id,
                      })
                    }
                    aria-label={`Remove ${track.title}`}
                    className="ml-2 rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit playlist">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label htmlFor="edit-pl-name" className="block text-sm font-medium text-[var(--text-primary)]">
              Name
            </label>
            <input
              id="edit-pl-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label htmlFor="edit-pl-desc" className="block text-sm font-medium text-[var(--text-primary)]">
              Description
            </label>
            <textarea
              id="edit-pl-desc"
              rows={2}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete playlist">
        <p className="text-sm text-[var(--text-secondary)]">
          Are you sure you want to delete <span className="font-semibold text-[var(--text-primary)]">{playlist.name}</span>? This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleteMutation.isPending} onClick={handleDelete}>
            Delete playlist
          </Button>
        </div>
      </Modal>

      <TrackContextMenuModal track={menuTrack} onClose={() => setMenuTrack(null)} />
    </div>
  );
}
