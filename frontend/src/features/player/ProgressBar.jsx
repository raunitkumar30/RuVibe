import { usePlayerStore } from "../../stores/player.store";
import { formatDuration } from "../../utils/formatDuration";

function dispatchSeek(value) {
  window.dispatchEvent(new CustomEvent("ruvibe:seek", { detail: Number(value) }));
}

export function PlayerProgressBar({ isLive, hasTrack }) {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  if (isLive) {
    return <div className="h-[3px] w-full bg-[var(--accent-primary)]" />;
  }

  return (
    <div className="relative h-[3px] w-full bg-[var(--bg-progress-track)]">
      <div
        className="h-full bg-[var(--accent-primary)] transition-[width] duration-150"
        style={{ width: `${progressPct}%` }}
      />
      {hasTrack && duration > 0 ? (
        <input
          type="range"
          min={0}
          max={duration}
          value={Math.min(currentTime, duration)}
          onChange={(e) => dispatchSeek(e.target.value)}
          aria-label="Seek track"
          className="absolute inset-0 h-3 w-full cursor-pointer opacity-0"
        />
      ) : null}
    </div>
  );
}

export function PlayerTimeDisplay({ isLive }) {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);

  return (
    <span className="text-xs tabular-nums text-[var(--text-muted)]">
      {isLive
        ? "LIVE"
        : `${formatDuration(currentTime)} / ${formatDuration(duration)}`}
    </span>
  );
}

export function ExpandedProgressBar({ isLive }) {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);

  if (isLive) {
    return (
      <span className="mt-4 rounded-[6px] bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-on-primary)]">
        LIVE STREAM
      </span>
    );
  }

  return (
    <div className="mt-4 w-full">
      <input
        type="range"
        min={0}
        max={duration || 100}
        value={Math.min(currentTime, duration || 100)}
        onChange={(e) => dispatchSeek(e.target.value)}
        aria-label="Seek audio position"
        className="w-full accent-[var(--accent-primary)]"
      />
      <div className="mt-1 flex justify-between text-xs tabular-nums text-[var(--text-muted)]">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
}
