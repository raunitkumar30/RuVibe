const VERSION_PATTERNS = [
  { tag: "remix", regex: /\b(remix|rework|mashup|club mix|dj mix)\b/i },
  { tag: "acoustic", regex: /\b(acoustic)\b/i },
  { tag: "unplugged", regex: /\b(unplugged)\b/i },
  { tag: "live", regex: /\b(live|live loop|coke studio)\b/i },
  { tag: "instrumental", regex: /\b(instrumental|karaoke)\b/i },
  { tag: "cover", regex: /\b(cover)\b/i },
  { tag: "lofi", regex: /\b(lo-?fi|slowed|reverb)\b/i },
  { tag: "female", regex: /\b(female version)\b/i },
];

function toPlaylistSlug(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function extractVersionTag(title) {
  const str = String(title || "");
  for (const { tag, regex } of VERSION_PATTERNS) {
    if (regex.test(str)) return tag;
  }
  return "original";
}

function cleanTitleForMatch(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/[\(\[]\s*(?:from|feat\.?|ft\.?|with|original motion picture)[^\)\]]*[\)\]]/gi, " ")
    .replace(/\s*[-–|]\s*(?:from|original motion picture soundtrack|title track|new version|original version|extended version|hindi single version|club remix).*$/gi, " ")
    .replace(/\|\s*coke studio.*$/gi, " ")
    .replace(/[^a-z0-9\u0900-\u097f\u0d00-\u0d7f]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitArtists(artistStr) {
  return String(artistStr || "")
    .replace(/^\s*E\s+(?=[A-Z])/g, "")
    .replace(/\band\b/gi, ",")
    .split(/[,&•|]+/)
    .map((part) =>
      part
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097f\s]+/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((a) => a.length >= 2);
}

function normalizeManualKey(title, artist) {
  const cleanTitle = cleanTitleForMatch(title) || String(title || "").toLowerCase().trim();
  const artists = splitArtists(artist);
  const primary = artists[0] || "unknown";
  const version = extractVersionTag(title);
  return `${cleanTitle}::${primary}::${version}`;
}

function tokenOverlapScore(a, b) {
  const tokensA = new Set(String(a || "").split(" ").filter(Boolean));
  const tokensB = new Set(String(b || "").split(" ").filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let shared = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) shared += 1;
  }
  return shared / Math.max(tokensA.size, tokensB.size);
}

/**
 * Scores a candidate track against target title, artist(s), and version.
 * Returns null if the match is uncertain, a preview, or a version mismatch.
 */
function scoreTrackMatch(candidate, targetTitle, targetArtist) {
  if (!candidate || candidate.isPreview || candidate.playbackType === "preview") {
    return null;
  }
  const hasProviderId = Boolean(
    candidate.providerTrackId ||
      String(candidate._id || "").replace(/^(?:album_song_|global_|chart_|jiosaavn_)/, "")
  );
  if (!hasProviderId || !candidate.uri) return null;

  const targetVersion = extractVersionTag(targetTitle);
  const candVersion = extractVersionTag(candidate.title);
  if (targetVersion !== candVersion) {
    return null;
  }

  const cleanTarget = cleanTitleForMatch(targetTitle);
  const cleanCand = cleanTitleForMatch(candidate.title);
  if (!cleanTarget || !cleanCand) return null;

  let titleScore = 0;
  if (cleanTarget === cleanCand) {
    titleScore = 60;
  } else {
    const overlap = tokenOverlapScore(cleanTarget, cleanCand);
    if (overlap >= 0.85) titleScore = 52;
    else if (overlap >= 0.7 && (cleanCand.includes(cleanTarget) || cleanTarget.includes(cleanCand))) {
      titleScore = 44;
    } else {
      return null;
    }
  }

  const targetArtists = splitArtists(targetArtist);
  const candArtists = splitArtists(candidate.artist || candidate.artistName || "");
  if (targetArtists.length === 0) {
    return titleScore >= 52 ? titleScore + 25 : null;
  }

  let matchedArtists = 0;
  for (const ta of targetArtists) {
    if (candArtists.some((ca) => ca.includes(ta) || ta.includes(ca))) {
      matchedArtists += 1;
    }
  }

  if (matchedArtists === 0) return null;

  const primaryMatched = candArtists.some(
    (ca) => ca.includes(targetArtists[0]) || targetArtists[0].includes(ca)
  );
  const artistScore = primaryMatched ? 35 : Math.min(30, matchedArtists * 15);
  const total = titleScore + artistScore;
  return total >= 75 ? total : null;
}

function pickAccurateMatch(candidates, targetTitle, targetArtist) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  let best = null;
  let bestScore = -1;
  for (const candidate of candidates) {
    const score = scoreTrackMatch(candidate, targetTitle, targetArtist);
    if (score !== null && score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

module.exports = {
  toPlaylistSlug,
  extractVersionTag,
  cleanTitleForMatch,
  splitArtists,
  normalizeManualKey,
  scoreTrackMatch,
  pickAccurateMatch,
};
