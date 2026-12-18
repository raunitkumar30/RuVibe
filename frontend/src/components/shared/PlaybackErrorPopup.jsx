import { AlertTriangle, RotateCcw, SkipForward, X } from "lucide-react";
import { PLAYBACK_STATUS } from "../../constants/playbackStatus";
import { usePlayerStore } from "../../stores/player.store";
import { Button } from "../ui/Button";

export function PlaybackErrorPopup() {
  const status = usePlayerStore((s) => s.status);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const playNext = usePlayerStore((s) => s.playNext);
  const setStatus = usePlayerStore((s) => s.setStatus);

  if (status !== PLAYBACK_STATUS.ERROR || !errorMessage) return null;

  return (
    <div
      role="alertdialog"
      aria-label="Playback error"
      className="fixed bottom-[68px] left-4 right-4 z-40 mx-auto max-w-md rounded-[12px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-4 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-primary)]" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Playback issue</h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{errorMessage}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setStatus(PLAYBACK_STATUS.PAUSED, "")}
          aria-label="Dismiss playback error"
          className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setStatus(PLAYBACK_STATUS.PAUSED, "")}
        >
          Dismiss
        </Button>
        {queue.length > 1 ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => playNext("user_skip")}
          >
            <SkipForward className="h-3.5 w-3.5" />
            Skip
          </Button>
        ) : null}
        {currentTrack ? (
          <Button
            size="sm"
            onClick={() => playTrack(currentTrack, queue)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        ) : null}
      </div>
    </div>
  );
}
