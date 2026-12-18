import { MoreHorizontal, Play } from "lucide-react";

const FALLBACK_ART =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

export function MediaCard({
  title,
  subtitle,
  coverArt,
  onClick,
  onPlay,
  onMore,
  className = "",
}) {
  return (
    <div
      className={`group flex flex-col rounded-[8px] p-2 transition-colors hover:bg-[var(--bg-surface-hover)] ${className}`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[5px] bg-[var(--bg-skeleton)]">
        <button
          type="button"
          onClick={onClick}
          className="h-full w-full text-left focus:outline-none"
          aria-label={title}
        >
          <img
            src={coverArt || FALLBACK_ART}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </button>

        {typeof onPlay === "function" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay();
            }}
            aria-label={`Play ${title}`}
            className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] opacity-0 shadow-md transition-all hover:bg-[var(--accent-primary-hover)] group-hover:opacity-100 focus:opacity-100"
          >
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </button>
        ) : null}

        {typeof onMore === "function" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMore();
            }}
            aria-label={`Options for ${title}`}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface)]/90 text-[var(--text-primary)] opacity-0 shadow-sm transition-opacity hover:bg-[var(--bg-surface)] group-hover:opacity-100 focus:opacity-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onClick}
        className="mt-2.5 text-left focus:outline-none"
      >
        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        {subtitle ? (
          <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
        ) : null}
      </button>
    </div>
  );
}
