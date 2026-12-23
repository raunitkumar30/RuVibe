const DEFAULT_COVER_FALLBACK =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

function formatImageSet(rawUrl, fallback = DEFAULT_COVER_FALLBACK) {
  if (!rawUrl) {
    return { thumbnail: fallback, coverArt: fallback };
  }
  const url = String(rawUrl);
  return {
    thumbnail: url.replace("50x50", "150x150"),
    coverArt: url.replace("150x150", "500x500").replace("50x50", "500x500"),
  };
}

function extractArtistId(item) {
  const primary = item?.more_info?.artistMap?.primary_artists?.[0];
  if (primary?.id) return String(primary.id);
  const perma = primary?.perma_url || "";
  const match = perma.match(/\/([^/]+)$/);
  if (match && match[1]) return match[1];
  const primaryName = item?.more_info?.primary_artists || item?.subtitle || "";
  return primaryName ? `artist_${encodeURIComponent(primaryName.split(",")[0].trim())}` : undefined;
}

function extractAlbumId(item) {
  if (item?.more_info?.album_id) return String(item.more_info.album_id);
  const url = item?.more_info?.album_url || "";
  const match = url.match(/\/([^/]+)$/);
  return match && match[1] ? match[1] : undefined;
}

function normalizeTrackKey(track) {
  const rawTitle = String(track?.title || "")
    .toLowerCase()
    .replace(/\s*[\(\[]\s*(?:from|feat\.?|ft\.?|ost|motion picture)[^\)\]]*[\)\]]/gi, "")
    .replace(/\s*-\s*single$/i, "")
    .replace(/[^a-z0-9\u0900-\u097f]+/gi, " ")
    .trim();

  // Group same song across different albums/compilations even if artist order swaps
  const durBucket = track?.duration ? Math.round(Number(track.duration) / 3) : 0;
  return `${rawTitle}::${durBucket}`;
}

function normalizePlaylistTrack(track) {
  if (!track || typeof track !== "object") return null;
  const obj = typeof track.toObject === "function" ? track.toObject() : track;
  const isUploaded = Boolean(obj.isUploaded);
  const source = isUploaded ? "upload" : obj.source || "jiosaavn";
  const playbackType = isUploaded
    ? "full"
    : obj.playbackType || (obj.uri ? "full" : "unavailable");
  const isPlayable = Boolean(
    source !== "legacy" &&
      playbackType !== "unavailable" &&
      (obj.uri || (source === "jiosaavn" && obj.providerTrackId))
  );
  const artistName =
    obj.artistName ||
    (typeof obj.artist === "string"
      ? obj.artist
      : obj.artist?.username || obj.artist?.name || "Artist");
  const artistId =
    obj.artistId ||
    (obj.artist?._id
      ? String(obj.artist._id)
      : obj.artist
      ? String(obj.artist)
      : undefined);

  return {
    _id: String(obj._id),
    title: obj.title || "Untitled",
    artist: artistName,
    artistId,
    album: obj.album || "Single",
    albumId: obj.albumId || undefined,
    coverArt: obj.coverArt || "",
    duration: Number(obj.duration) || 0,
    genre: obj.genre || (Array.isArray(obj.genres) && obj.genres[0]) || "Music",
    genres:
      Array.isArray(obj.genres) && obj.genres.length > 0
        ? obj.genres
        : obj.genre
        ? [obj.genre]
        : [],
    language: obj.language || "Unknown",
    moods: Array.isArray(obj.moods) ? obj.moods : [],
    uri: obj.uri || "",
    source,
    providerTrackId: obj.providerTrackId || undefined,
    metadataSource: isUploaded ? "upload" : obj.metadataSource || "ruvibe",
    playbackType,
    isPlayable,
    isPreview: playbackType === "preview",
    isUploaded,
  };
}

function normalizeDiscoverPlaylist(playlist) {
  const obj = typeof playlist?.toObject === "function" ? playlist.toObject() : { ...playlist };
  const isManual = obj.source === "manual";
  const normalizedMusics = Array.isArray(obj.musics)
    ? obj.musics
        .map(normalizePlaylistTrack)
        .filter((t) => {
          if (!t) return false;
          if (isManual) return true;
          return (
            t.source !== "legacy" &&
            t.playbackType !== "unavailable" &&
            t.playbackType !== "preview" &&
            t.isPlayable
          );
        })
    : [];
  const coverImages = [
    ...new Set(
      normalizedMusics
        .map((t) => t.coverArt)
        .filter(
          (url) =>
            typeof url === "string" &&
            url.trim() !== "" &&
            url !== DEFAULT_COVER_FALLBACK
        )
    ),
  ].slice(0, 4);

  const explicitCover =
    obj.coverArt && obj.coverArt !== DEFAULT_COVER_FALLBACK ? obj.coverArt : "";

  return {
    ...obj,
    coverArt: explicitCover,
    trackCount: normalizedMusics.length,
    coverImages,
    musics: normalizedMusics,
  };
}

function normalizeDiscoverPlaylistSummary(playlist) {
  const normalized = normalizeDiscoverPlaylist(playlist);
  const coverArt =
    normalized.coverArt ||
    (normalized.coverImages?.length >= 4 ? "" : normalized.coverImages?.[0] || "");
  return {
    _id: normalized._id,
    name: normalized.name,
    slug: normalized.slug,
    description: normalized.description,
    coverArt,
    coverImages: normalized.coverImages || [],
    trackCount: normalized.trackCount,
    isSystem: normalized.isSystem,
    source: normalized.source,
    musics: [],
  };
}

module.exports = {
  DEFAULT_COVER_FALLBACK,
  formatImageSet,
  extractArtistId,
  extractAlbumId,
  normalizeTrackKey,
  normalizePlaylistTrack,
  normalizeDiscoverPlaylist,
  normalizeDiscoverPlaylistSummary,
};
