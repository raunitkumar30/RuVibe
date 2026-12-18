const BADGE_VARIANTS = {
  default: "bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
  ink: "bg-[var(--accent-primary)] text-[var(--accent-on-primary)] border border-[var(--accent-primary)]",
  outline: "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]",
  warning: "bg-amber-50 text-amber-800 border border-amber-300",
  unavailable: "bg-[var(--bg-surface-hover)] text-[var(--text-muted)] border border-[var(--border-player)]",
};

export function Badge({ variant = "default", className = "", children }) {
  return (
    <span
      className={`inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-medium leading-tight ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
