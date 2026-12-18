const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export function PlaybackSpeed({ playbackRate, onSelectRate }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-[var(--text-muted)]">Speed:</span>
      {SPEED_OPTIONS.map((rate) => (
        <button
          key={rate}
          type="button"
          onClick={() => onSelectRate(rate)}
          className={`rounded-[6px] px-2 py-1 font-medium ${
            playbackRate === rate
              ? "bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
              : "bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {rate}x
        </button>
      ))}
    </div>
  );
}
