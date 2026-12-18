import { useState } from "react";
import { Check, FolderPlus, ListPlus, Play, Radio, Share2 } from "lucide-react";
import { Modal } from "../ui/Modal";
import { playbackApi } from "../../api/playback.api";
import { normalizeTrack } from "../../utils/normalizeTrack";
import { usePlayerStore } from "../../stores/player.store";
import { useMe } from "../../hooks/useAuth";
import { useAddTrackToPlaylist, useMyPlaylists } from "../../hooks/usePlaylists";
import { getApiErrorMessage } from "../../api/client";

export function TrackContextMenuModal({ track, onClose }) {
  const { data: user } = useMe();
  const { data: myPlaylists = [] } = useMyPlaylists();
  const addTrackMutation = useAddTrackToPlaylist();

  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [feedback, setFeedback] = useState("");

  if (!track) return null;

  const handleStartRadio = async () => {
    try {
      const raw = await playbackApi.getSongRadio(track._id);
      const tracks = raw.map(normalizeTrack).filter((t) => t && t.isPlayable);
      if (tracks.length > 0) {
        playTrack(tracks[0], tracks);
      } else {
        playTrack(track, [track]);
      }
    } catch {
      playTrack(track, [track]);
    } finally {
      onClose?.();
    }
  };

  const handleAddToPlaylist = async (playlist) => {
    setFeedback("");
    try {
      await addTrackMutation.mutateAsync({ playlistId: playlist._id, track });
      setFeedback(`Added to "${playlist.name}"`);
    } catch (err) {
      setFeedback(getApiErrorMessage(err, "Could not add track"));
    }
  };

  return (
    <Modal open={Boolean(track)} onClose={onClose} title={track.title} maxWidth="max-w-xs">
      <p className="mb-3 truncate text-xs text-[var(--text-muted)]">{track.artist}</p>
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => {
            playTrack(track, [track]);
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <Play className="h-4 w-4" />
          Play now
        </button>

        <button
          type="button"
          onClick={() => {
            addToQueue(track);
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <ListPlus className="h-4 w-4" />
          Add to queue
        </button>

        <button
          type="button"
          onClick={handleStartRadio}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <Radio className="h-4 w-4" />
          Start song radio
        </button>

        <button
          type="button"
          onClick={async () => {
            const url = `${window.location.origin}/search?q=${encodeURIComponent(track.title)}`;
            await navigator.clipboard?.writeText?.(url).catch(() => {});
            setFeedback("Link copied to clipboard");
          }}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <Share2 className="h-4 w-4" />
          Share song
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => setShowPlaylists((prev) => !prev)}
            className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
          >
            <FolderPlus className="h-4 w-4" />
            Add to playlist
          </button>
        ) : null}
      </div>

      {showPlaylists && user ? (
        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
          {myPlaylists.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No personal playlists yet.</p>
          ) : (
            <ul className="max-h-40 space-y-1 overflow-y-auto">
              {myPlaylists.map((pl) => (
                <li key={pl._id}>
                  <button
                    type="button"
                    disabled={addTrackMutation.isPending}
                    onClick={() => handleAddToPlaylist(pl)}
                    className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <span className="truncate">{pl.name}</span>
                    <Check className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {feedback ? (
            <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">{feedback}</p>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
