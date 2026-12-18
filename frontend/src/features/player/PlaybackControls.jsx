import {
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { REPEAT_MODE } from "../../constants/playbackStatus";

export function PlaybackControls({
  hasTrack,
  isPlaying,
  isLoading,
  isShuffle,
  repeatMode,
  isQueueOpen,
  onToggleShuffle,
  onPrev,
  onTogglePlayPause,
  onNext,
  onCycleRepeat,
  onToggleQueue,
}) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={onToggleShuffle}
        aria-label="Shuffle"
        aria-pressed={isShuffle}
        className={`hidden rounded-full p-1.5 sm:inline-flex ${
          isShuffle
            ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)]"
        }`}
      >
        <Shuffle className="h-4 w-4" />
      </button>

      <button
        type="button"
        disabled={!hasTrack}
        onClick={onPrev}
        aria-label="Previous track"
        className="rounded-full p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface-active-hover)] disabled:opacity-40"
      >
        <SkipBack className="h-4 w-4" />
      </button>

      <button
        type="button"
        disabled={!hasTrack}
        onClick={onTogglePlayPause}
        aria-label={isPlaying ? "Pause" : "Play"}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
      >
        {isLoading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : isPlaying ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        )}
      </button>

      <button
        type="button"
        disabled={!hasTrack}
        onClick={onNext}
        aria-label="Next track"
        className="rounded-full p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface-active-hover)] disabled:opacity-40"
      >
        <SkipForward className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onCycleRepeat}
        aria-label="Repeat"
        className={`hidden rounded-full p-1.5 sm:inline-flex ${
          repeatMode !== REPEAT_MODE.OFF
            ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)]"
        }`}
      >
        {repeatMode === REPEAT_MODE.ONE ? (
          <Repeat1 className="h-4 w-4" />
        ) : (
          <Repeat className="h-4 w-4" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggleQueue}
        aria-label="Toggle queue"
        aria-pressed={isQueueOpen}
        className={`rounded-full p-1.5 md:hidden ${
          isQueueOpen
            ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-active-hover)]"
        }`}
      >
        <ListMusic className="h-4 w-4" />
      </button>
    </div>
  );
}
