export const RECENT_SEARCHES_KEY = "ruvibe-recent-searches";
export const MAX_RECENT_SEARCHES = 10;

export const SUGGESTED_SEARCHES = [
  "Arijit Singh",
  "Justin Bieber",
  "Saiyaara",
  "Desi Hits",
  "Hot Hits Hindi",
  "Lofi Chill",
];

export function getRecentSearches() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || "[]");
    return Array.isArray(raw)
      ? raw.filter((item) => typeof item === "string" && item.trim().length > 0).slice(0, MAX_RECENT_SEARCHES)
      : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(term) {
  const clean = String(term || "").trim();
  if (clean.length < 2) return getRecentSearches();

  const existing = getRecentSearches().filter(
    (item) => item.toLowerCase() !== clean.toLowerCase()
  );
  const next = [clean, ...existing].slice(0, MAX_RECENT_SEARCHES);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeRecentSearch(term) {
  const target = String(term || "").trim().toLowerCase();
  const next = getRecentSearches().filter((item) => item.toLowerCase() !== target);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage quota errors
  }
  return [];
}
