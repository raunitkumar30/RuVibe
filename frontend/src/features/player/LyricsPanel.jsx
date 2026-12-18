import { X } from "lucide-react";

export function LyricsPanel({ isLive, isLoading, lyrics, onClose }) {
  return (
    <div className="flex flex-col border-t border-[var(--border-subtle)] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Lyrics</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close now playing"
          className="hidden rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] md:inline-flex"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex-1 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
        {isLive
          ? "Lyrics are unavailable for live radio streams."
          : isLoading
          ? "Loading lyrics..."
          : lyrics || "Lyrics are not available for this track."}
      </div>
    </div>
  );
}
