import { Edit3, Trash2 } from "lucide-react";
import { TrackRow } from "../../components/cards/TrackRow";
import { EmptyState } from "../../components/feedback/EmptyState";

export function ManageTracks({
  uploads,
  isLoading,
  currentTrack,
  isPlaying,
  onPlay,
  onEdit,
  onDelete,
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">Your uploads</h2>
      {isLoading ? (
        <p className="text-sm text-[var(--text-muted)]">Loading uploads...</p>
      ) : uploads.length === 0 ? (
        <EmptyState
          title="No uploaded tracks yet"
          description="Upload your first original track above."
        />
      ) : (
        <div className="border-t border-[var(--border-subtle)]">
          {uploads.map((track, idx) => {
            const active =
              currentTrack && String(currentTrack._id) === String(track._id);
            return (
              <div key={track._id} className="flex items-center">
                <div className="min-w-0 flex-1">
                  <TrackRow
                    index={idx + 1}
                    track={track}
                    isActive={Boolean(active)}
                    isPlaying={Boolean(active && isPlaying)}
                    onPlay={(t) => onPlay(t, uploads)}
                  />
                </div>
                <div className="ml-2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(track)}
                    aria-label={`Edit ${track.title}`}
                    className="rounded-full p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(track._id)}
                    aria-label={`Delete ${track.title}`}
                    className="rounded-full p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
