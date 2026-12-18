import { Play } from "lucide-react";

const FALLBACK_ART =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80";

export function QuickPickCard({ track, isActive = false, onPlay, className = "" }) {
  const isPlayable = track?.isPlayable !== false;

  return (
    <button
      type="button"
      onClick={() => isPlayable && onPlay?.(track)}
      disabled={!isPlayable}
      className={`group flex h-14 w-full items-center overflow-hidden rounded-[8px] border text-left transition-colors ${
        isActive
          ? "border-[var(--accent-primary)] bg-[var(--bg-surface-hover)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]"
      } disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <img
        src={track?.coverArt || FALLBACK_ART}
        alt={track?.title || "Track"}
        loading="lazy"
        className="h-14 w-14 shrink-0 object-cover"
      />
      <div className="min-w-0 flex-1 px-3">
        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{track?.title}</p>
        <p className="truncate text-xs text-[var(--text-muted)]">{track?.artist}</p>
      </div>
      <span
        className={`mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] transition-opacity ${
          isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
        aria-hidden="true"
      >
        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
      </span>
    </button>
  );
}
