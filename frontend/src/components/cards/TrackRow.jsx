import { Heart, MoreHorizontal, Pause, Play } from "lucide-react";
import { Badge } from "../ui/Badge";
import { formatDuration } from "../../utils/formatDuration";

const FALLBACK_ART =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80";

export function TrackRow({
  track,
  index,
  isPlaying = false,
  isActive = false,
  isLiked = false,
  onPlay,
  onToggleLike,
  onMore,
  className = "",
}) {
  const isPlayable = track?.isPlayable !== false;
  const isPreview = track?.playbackType === "preview" || track?.isPreview;

  return (
    <div
      className={`group flex h-[60px] items-center gap-3 border-b border-[var(--border-subtle)] px-2 transition-colors hover:bg-[var(--bg-surface-hover)] ${
        isActive ? "bg-[var(--bg-surface-hover)]" : "bg-transparent"
      } ${!isPlayable ? "opacity-60" : ""} ${className}`}
    >
      <div className="flex w-7 shrink-0 items-center justify-center text-xs font-medium text-[var(--text-muted)]">
        {isPlayable ? (
          <button
            type="button"
            onClick={() => onPlay?.(track)}
            aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-surface-active-hover)]"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <>
                <span className="group-hover:hidden">{index ?? "•"}</span>
                <Play className="hidden h-3.5 w-3.5 fill-current group-hover:block" />
              </>
            )}
          </button>
        ) : (
          <span>{index ?? "–"}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => isPlayable && onPlay?.(track)}
        disabled={!isPlayable}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none disabled:cursor-not-allowed"
      >
        <img
          src={track?.coverArt || FALLBACK_ART}
          alt={track?.title || "Track cover"}
          loading="lazy"
          className="h-11 w-11 shrink-0 rounded-[4px] object-cover"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{track?.title}</p>
            {!isPlayable ? <Badge variant="unavailable">Unavailable</Badge> : null}
            {isPlayable && isPreview ? <Badge variant="warning">Preview</Badge> : null}
          </div>
          <p className="truncate text-xs text-[var(--text-muted)]">{track?.artist}</p>
        </div>
      </button>

      <div className="flex items-center gap-2">
        {typeof onToggleLike === "function" ? (
          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
            className={`rounded-full p-1.5 transition-colors hover:bg-[var(--bg-surface-active-hover)] ${
              isLiked ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
            }`}
          >
            <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
          </button>
        ) : null}

        <span className="w-10 text-right text-xs tabular-nums text-[var(--text-muted)]">
          {formatDuration(track?.duration)}
        </span>

        {typeof onMore === "function" ? (
          <button
            type="button"
            onClick={(e) => onMore(track, e)}
            aria-label={`More options for ${track.title}`}
            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-active-hover)] hover:text-[var(--text-primary)]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
