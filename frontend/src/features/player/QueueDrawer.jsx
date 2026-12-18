import { ArrowDown, ArrowUp, Play, Trash2, X } from "lucide-react";
import { usePlayerStore } from "../../stores/player.store";

export function QueueDrawer() {
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  if (!isQueueOpen) return null;

  return (
    <aside
      aria-label="Playback queue"
      className="fixed bottom-[66px] right-4 z-40 flex max-h-[65vh] w-[calc(100vw-2rem)] max-w-sm flex-col rounded-[12px] border border-[var(--border-ink)] bg-[var(--bg-surface)] shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Queue ({queue.length})
        </h2>
        <div className="flex items-center gap-2">
          {queue.length > 1 ? (
            <button
              type="button"
              onClick={clearQueue}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setQueueOpen(false)}
            aria-label="Close queue"
            className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {queue.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">Your queue is empty.</p>
        ) : (
          <ul className="space-y-1">
            {queue.map((track, idx) => {
              const isCurrent = idx === currentIndex;
              return (
                <li
                  key={`${track._id}_${idx}`}
                  className={`flex items-center gap-2 rounded-[8px] px-2 py-1.5 ${
                    isCurrent ? "bg-[var(--bg-surface-hover)]" : "hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playTrack(track, queue)}
                    aria-label={`Play ${track.title}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-surface-active-hover)]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {track.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{track.artist}</p>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => reorderQueue(idx, idx - 1)}
                      aria-label={`Move ${track.title} up`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queue.length - 1}
                      onClick={() => reorderQueue(idx, idx + 1)}
                      aria-label={`Move ${track.title} down`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromQueue(idx)}
                      aria-label={`Remove ${track.title} from queue`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
