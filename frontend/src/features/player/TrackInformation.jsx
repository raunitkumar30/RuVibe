import { Music } from "lucide-react";

export function TrackInformation({ currentTrack, errorMessage, onOpenExpanded }) {
  return (
    <button
      type="button"
      disabled={!currentTrack}
      aria-label={currentTrack ? `Open now playing for ${currentTrack.title}` : "Open now playing"}
      onClick={() => currentTrack && onOpenExpanded()}
      className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
    >
      {currentTrack?.coverArt ? (
        <img
          src={currentTrack.coverArt}
          alt={currentTrack.title}
          className="h-10 w-10 shrink-0 rounded-[5px] object-cover"
        />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] bg-[var(--bg-placeholder)] text-white">
          <Music className="h-4 w-4" />
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
          {currentTrack?.title || "Ready to play"}
        </p>
        <p className="truncate text-xs text-[var(--text-muted)]">
          {errorMessage || currentTrack?.artist || "Select any song on RuVibe"}
        </p>
      </div>
    </button>
  );
}
