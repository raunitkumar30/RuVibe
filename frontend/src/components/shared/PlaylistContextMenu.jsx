import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, Edit3, ListMusic, Play, Share2, Trash2 } from "lucide-react";
import { ActionSheet } from "../ui/ActionSheet";
import { usePlayerStore } from "../../stores/player.store";
import { useMe } from "../../hooks/useAuth";
import { useToggleSavePlaylist } from "../../hooks/usePlaylists";
import { useAuthSessionStore } from "../../stores/authSession.store";

export function PlaylistContextMenu({
  playlist,
  isSaved = false,
  onEdit,
  onDelete,
  onClose,
}) {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const openAuthModal = useAuthSessionStore((s) => s.openAuthModal);
  const toggleSaveMutation = useToggleSavePlaylist();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [feedback, setFeedback] = useState("");

  if (!playlist) return null;

  const tracks = (playlist.musics || []).filter((t) => t && t.isPlayable !== false);
  const isOwner =
    Boolean(user && !playlist.isSystem) &&
    String(playlist.user?._id || playlist.user) === String(user._id);
  const targetId = playlist.slug || playlist._id;

  const handleShare = async () => {
    const url = `${window.location.origin}/playlists/${targetId}`;
    await navigator.clipboard?.writeText?.(url).catch(() => {});
    setFeedback("Playlist link copied");
  };

  return (
    <ActionSheet
      open={Boolean(playlist)}
      onClose={onClose}
      title={playlist.name}
      subtitle={`${playlist.musics?.length || 0} tracks`}
    >
      <button
        type="button"
        disabled={tracks.length === 0}
        onClick={() => {
          if (tracks[0]) playTrack(tracks[0], tracks);
          onClose?.();
        }}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-40"
      >
        <Play className="h-4 w-4" />
        Play playlist
      </button>

      <button
        type="button"
        onClick={() => {
          navigate(`/playlists/${targetId}`);
          onClose?.();
        }}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
      >
        <ListMusic className="h-4 w-4" />
        Open playlist
      </button>

      {playlist.isSystem ? (
        <button
          type="button"
          onClick={() => {
            if (!user) {
              onClose?.();
              openAuthModal("login");
              return;
            }
            toggleSaveMutation.mutate({ playlistId: playlist._id, saved: !isSaved });
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <Bookmark className="h-4 w-4" />
          {isSaved ? "Remove from library" : "Save to library"}
        </button>
      ) : null}

      {isOwner && typeof onEdit === "function" ? (
        <button
          type="button"
          onClick={() => {
            onEdit(playlist);
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <Edit3 className="h-4 w-4" />
          Edit playlist
        </button>
      ) : null}

      {isOwner && typeof onDelete === "function" ? (
        <button
          type="button"
          onClick={() => {
            onDelete(playlist);
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
          Delete playlist
        </button>
      ) : null}

      <button
        type="button"
        onClick={handleShare}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
      >
        <Share2 className="h-4 w-4" />
        Share playlist
      </button>

      {feedback ? (
        <p className="px-3 pt-1 text-xs font-medium text-[var(--text-primary)]">{feedback}</p>
      ) : null}
    </ActionSheet>
  );
}
