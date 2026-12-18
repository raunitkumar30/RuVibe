import { useEffect } from "react";
import { X } from "lucide-react";

/**
 * Responsive contextual dialog: bottom sheet on mobile (<640px),
 * centered contextual menu on tablet/desktop.
 */
export function ActionSheet({ open, onClose, title, subtitle = "", children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full rounded-t-[14px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-4 shadow-xl sm:max-w-xs sm:rounded-[12px]">
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle ? (
              <p className="truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2 space-y-1">{children}</div>
      </div>
    </div>
  );
}
