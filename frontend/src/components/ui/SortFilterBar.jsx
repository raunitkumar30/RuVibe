export function SortFilterBar({
  filters = [],
  activeFilter = "",
  onFilterChange,
  sortOptions = [],
  activeSort = "",
  onSortChange,
  className = "",
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      {filters.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter options">
          {filters.map((f) => {
            const active = activeFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange?.(f.value)}
                className={`h-8 rounded-[16px] border px-3.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      ) : (
        <div />
      )}

      {sortOptions.length > 0 ? (
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>Sort by</span>
          <select
            aria-label="Sort by"
            value={activeSort}
            onChange={(e) => onSortChange?.(e.target.value)}
            className="h-8 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
