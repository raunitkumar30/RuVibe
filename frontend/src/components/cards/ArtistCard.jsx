const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80";

export function ArtistCard({ name, subtitle = "Artist", image, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center rounded-[8px] p-3 text-center transition-colors hover:bg-[var(--bg-surface-hover)] ${className}`}
    >
      <div className="aspect-square w-full max-w-[140px] overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-skeleton)]">
        <img
          src={image || FALLBACK_AVATAR}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>
      <p className="mt-2.5 w-full truncate text-sm font-semibold text-[var(--text-primary)]">{name}</p>
      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
    </button>
  );
}
