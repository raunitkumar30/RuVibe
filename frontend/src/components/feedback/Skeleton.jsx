export function SkeletonBox({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-[6px] bg-[var(--bg-skeleton)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function MediaCardSkeleton() {
  return (
    <div className="flex flex-col p-2" aria-hidden="true">
      <SkeletonBox className="aspect-square w-full rounded-[5px]" />
      <SkeletonBox className="mt-2.5 h-4 w-3/4" />
      <SkeletonBox className="mt-1.5 h-3 w-1/2" />
    </div>
  );
}

export function QuickPickSkeleton() {
  return (
    <div
      className="flex h-14 items-center overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      aria-hidden="true"
    >
      <SkeletonBox className="h-14 w-14 shrink-0 rounded-none" />
      <div className="flex-1 px-3">
        <SkeletonBox className="h-3.5 w-2/3" />
        <SkeletonBox className="mt-1.5 h-3 w-1/2" />
      </div>
    </div>
  );
}

export function TrackRowSkeleton() {
  return (
    <div
      className="flex h-[60px] items-center gap-3 border-b border-[var(--border-subtle)] px-2"
      aria-hidden="true"
    >
      <SkeletonBox className="h-4 w-5" />
      <SkeletonBox className="h-11 w-11 shrink-0 rounded-[4px]" />
      <div className="flex-1">
        <SkeletonBox className="h-3.5 w-40" />
        <SkeletonBox className="mt-1.5 h-3 w-24" />
      </div>
      <SkeletonBox className="h-3 w-10" />
    </div>
  );
}
