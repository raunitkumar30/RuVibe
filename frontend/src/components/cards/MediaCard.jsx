import { MoreHorizontal, Play } from "lucide-react";
import { CoverCollage } from "../ui/CoverCollage";

export function MediaCard({
  title,
  subtitle,
  coverArt,
  coverImages,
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
          <CoverCollage
            coverArt={coverArt}
            images={coverImages}
            alt={title}
            className="transition-transform duration-200 group-hover:scale-[1.02]"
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
            className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] opacity-100 shadow-md transition-all hover:bg-[var(--accent-primary-hover)] focus:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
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
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-surface)]/90 text-[var(--text-primary)] opacity-100 shadow-sm transition-opacity hover:bg-[var(--bg-surface)] focus:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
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
