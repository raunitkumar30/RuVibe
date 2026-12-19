// Only decode the application prefix. Raw IDs can contain '-' and '_'.
function trackIdentity({ _id, musicId, source, providerTrackId, isPreview } = {}) {
  const key = String(musicId || _id || "").trim();
  const preview = source === "itunes" || key.startsWith("itunes_") || isPreview === true;
  const raw = String(providerTrackId || "").trim();
  const id = raw || key.replace(/^(?:album_song_|global_|chart_|jiosaavn_|itunes_)/, "");
  return { source: preview ? "itunes" : "jiosaavn", providerTrackId: id };
}

// Older playlists persisted an album row ID as the provider ID.
function storedIdentity(doc) {
  const id = String(doc.providerTrackId || "").replace(/^album_song_/, "");
  return trackIdentity({ source: doc.source, providerTrackId: id,
    isPreview: doc.playbackType === "preview" && /^\d+$/.test(id) });
}

module.exports = { trackIdentity, storedIdentity };
