import { AlertCircle } from "lucide-react";
import { Button } from "../ui/Button";

export function ErrorState({
  title = "Unable to load content",
  message = "Please try again in a moment.",
  onRetry = null,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-6 py-10 text-center"
    >
      <AlertCircle className="mb-2 h-6 w-6 text-[var(--text-secondary)]" />
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">{message}</p>
      {typeof onRetry === "function" ? (
        <Button className="mt-4" variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
