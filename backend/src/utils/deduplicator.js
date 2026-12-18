const { normalizeTrackKey } = require("./trackNormalizer");

function dedupeTracks(tracks) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const unique = [];

  for (const track of tracks) {
    const id = track?._id ? String(track._id) : null;
    if (id && seenIds.has(id)) continue;

    const key = normalizeTrackKey(track);
    if (key !== "::" && seenKeys.has(key)) continue;

    if (id) seenIds.add(id);
    if (key !== "::") seenKeys.add(key);
    unique.push(track);
  }

  return unique;
}

function normalizeMatchText(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/\s*[\(\[].*?[\)\]]\s*/g, " ")
    .replace(/[^a-z0-9\u0900-\u097f]+/gi, " ")
    .trim();
}

function pickBestMatch(candidates, title, artistName) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const targetTitle = normalizeMatchText(title);
  const targetArtist = normalizeMatchText(artistName);

  const exact = candidates.find((c) => {
    const cTitle = normalizeMatchText(c.title);
    const cArtist = normalizeMatchText(c.artist);
    return c.uri && cTitle.includes(targetTitle) && (!targetArtist || cArtist.includes(targetArtist));
  });
  return exact || candidates.find((c) => Boolean(c?.uri)) || null;
}

module.exports = {
  dedupeTracks,
  normalizeMatchText,
  pickBestMatch,
};
