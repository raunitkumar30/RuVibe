import { Button } from "../ui/Button";

export function EmptyState({
  icon = null,
  title = "Nothing here yet",
  description = "",
  actionLabel = "",
  onAction = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-6 py-12 text-center">
      {icon ? <div className="mb-3 text-[var(--text-muted)]">{icon}</div> : null}
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">{description}</p>
      ) : null}
      {actionLabel && typeof onAction === "function" ? (
        <Button className="mt-4" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
