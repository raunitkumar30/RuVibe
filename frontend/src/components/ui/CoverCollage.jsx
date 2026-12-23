const FALLBACK_ART =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

export function CoverCollage({ images = [], coverArt = "", alt = "Playlist cover", className = "" }) {
  const unique = [...new Set((images || []).filter(Boolean))].slice(0, 4);

  if (coverArt) {
    return (
      <img
        src={coverArt}
        alt={alt}
        loading="lazy"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (unique.length >= 4) {
    return (
      <div className={`grid h-full w-full grid-cols-2 grid-rows-2 overflow-hidden ${className}`}>
        {unique.map((src, idx) => (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt={`${alt} ${idx + 1}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ))}
      </div>
    );
  }

  return (
    <img
      src={unique[0] || FALLBACK_ART}
      alt={alt}
      loading="lazy"
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
