import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Disc3, Play, Share2 } from "lucide-react";
import { ActionSheet } from "../ui/ActionSheet";
import { catalogApi } from "../../api/catalog.api";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { usePlayerStore } from "../../stores/player.store";

export function AlbumContextMenu({ album, onClose }) {
  const navigate = useNavigate();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [feedback, setFeedback] = useState("");

  if (!album) return null;

  const handlePlayAlbum = async () => {
    let tracks = (album.musics || []).map(normalizeTrack).filter((t) => t && t.isPlayable);
    if (tracks.length === 0 && album._id) {
      const full = await catalogApi.getAlbumById(album._id).catch(() => null);
      tracks = (full?.musics || []).map(normalizeTrack).filter((t) => t && t.isPlayable);
    }
    if (tracks.length > 0) {
      playTrack(tracks[0], tracks);
    }
    onClose?.();
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/albums/${album._id}`;
    await navigator.clipboard?.writeText?.(url).catch(() => {});
    setFeedback("Album link copied");
  };

  return (
    <ActionSheet
      open={Boolean(album)}
      onClose={onClose}
      title={album.title}
      subtitle={album.artistName || album.artist?.username || "Album"}
    >
      <button
        type="button"
        onClick={handlePlayAlbum}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
      >
        <Play className="h-4 w-4" />
        Play album
      </button>

      <button
        type="button"
        onClick={() => {
          navigate(`/albums/${album._id}`);
          onClose?.();
        }}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
      >
        <Disc3 className="h-4 w-4" />
        Open album
      </button>

      <button
        type="button"
        onClick={handleShare}
        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
      >
        <Share2 className="h-4 w-4" />
        Share album
      </button>

      {feedback ? (
        <p className="px-3 pt-1 text-xs font-medium text-[var(--text-primary)]">{feedback}</p>
      ) : null}
    </ActionSheet>
  );
}
