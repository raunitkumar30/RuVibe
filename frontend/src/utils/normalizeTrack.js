import { MUSIC_SOURCES, PLAYBACK_TYPES } from "../constants/musicSources";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80";

/**
 * Normalizes any track object from MongoDB, curated discovery, or live search
 * into the unified RuVibe track contract.
 */
export function normalizeTrack(raw) {
  if (!raw || typeof raw !== "object") return null;

  const isUploaded = Boolean(raw.isUploaded);
  const source = isUploaded ? MUSIC_SOURCES.UPLOAD : raw.source || MUSIC_SOURCES.JIOSAAVN;
  const playbackType = isUploaded
    ? PLAYBACK_TYPES.FULL
    : raw.playbackType || (raw.isPreview ? PLAYBACK_TYPES.PREVIEW : raw.uri ? PLAYBACK_TYPES.FULL : PLAYBACK_TYPES.UNAVAILABLE);

  const isPlayable =
    typeof raw.isPlayable === "boolean"
      ? raw.isPlayable
      : Boolean(
          source !== MUSIC_SOURCES.LEGACY &&
            playbackType !== PLAYBACK_TYPES.UNAVAILABLE &&
            (raw.uri || (source === MUSIC_SOURCES.JIOSAAVN && raw.providerTrackId))
        );

  const artistName =
    raw.artistName ||
    (typeof raw.artist === "string"
      ? raw.artist
      : raw.artist?.username || raw.artist?.name || "Artist");

  const artistId =
    raw.artistId ||
    (raw.artist?._id
      ? String(raw.artist._id)
      : raw.artist && typeof raw.artist === "object"
      ? undefined
      : undefined);

  const genres =
    Array.isArray(raw.genres) && raw.genres.length > 0
      ? raw.genres
      : raw.genre
      ? [raw.genre]
      : [];

  return {
    _id: String(raw._id || raw.id || ""),
    title: raw.title || "Untitled Track",
    artist: artistName,
    artistId,
    album: raw.album || "Single",
    albumId: raw.albumId || undefined,
    coverArt: raw.coverArt || FALLBACK_COVER,
    duration: Number(raw.duration) || 0,
    genre: raw.genre || genres[0] || "Music",
    genres,
    language: raw.language || "Unknown",
    moods: Array.isArray(raw.moods) ? raw.moods : [],
    uri: raw.uri || "",
    source,
    providerTrackId: raw.providerTrackId || undefined,
    metadataSource: isUploaded ? MUSIC_SOURCES.UPLOAD : raw.metadataSource || MUSIC_SOURCES.RUVIBE,
    playbackType,
    isPlayable,
    isPreview: playbackType === PLAYBACK_TYPES.PREVIEW || Boolean(raw.isPreview),
    isUploaded,
  };
}
