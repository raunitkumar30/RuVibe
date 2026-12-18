import { ErrorState } from "../../components/feedback/ErrorState";

export function ArtistStatsCards({ analytics, uploadsCount, isError, onRetry }) {
  if (isError) {
    return <ErrorState title="Could not load analytics" onRetry={onRetry} />;
  }

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Total Tracks</p>
        <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
          {analytics?.totalTracks ?? uploadsCount}
        </p>
      </div>
      <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Total Plays</p>
        <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
          {analytics?.totalPlays ?? 0}
        </p>
      </div>
      <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Total Likes</p>
        <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
          {analytics?.totalLikes ?? 0}
        </p>
      </div>
    </section>
  );
}
