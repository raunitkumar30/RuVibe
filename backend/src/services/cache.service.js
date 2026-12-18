const CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const responseCache = new Map();

function getCached(key, ttlMs = CACHE_TTL_MS) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > ttlMs) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, at: Date.now() });
}

function clearCache() {
  responseCache.clear();
}

module.exports = {
  CACHE_TTL_MS,
  MAX_CACHE_ENTRIES,
  getCached,
  setCached,
  clearCache,
};
