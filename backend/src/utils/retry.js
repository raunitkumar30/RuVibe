const axios = require("axios");

const CATALOG_DEADLINE_MS = 10000;

class CatalogUnavailableError extends Error {
  constructor(message = "Upstream catalog provider is temporarily unavailable") {
    super(message);
    this.name = "CatalogUnavailableError";
    this.statusCode = 503;
  }
}

function createRequestBudget(deadlineMs = CATALOG_DEADLINE_MS) {
  const startedAt = Date.now();
  const unavailable = new Set();
  return {
    remainingMs: () => Math.max(0, deadlineMs - (Date.now() - startedAt)),
    isExpired: () => Date.now() - startedAt >= deadlineMs,
    markUnavailable: (provider) => unavailable.add(provider),
    isUnavailable: (provider) => unavailable.has(provider),
  };
}

async function fetchWithBudget(url, params, stepTimeoutMs, budget, provider) {
  if (!url || budget.isUnavailable(provider) || budget.isExpired()) {
    throw new CatalogUnavailableError(`${provider} unavailable or budget exceeded`);
  }
  const timeout = Math.min(stepTimeoutMs, budget.remainingMs());
  if (timeout <= 50) throw new CatalogUnavailableError(`${provider} budget exhausted`);
  try {
    return await axios.get(url, { params, timeout });
  } catch (err) {
    const status = err.response?.status;
    if (!status || status >= 500 || status === 429 || err.code === "ECONNABORTED") {
      budget.markUnavailable(provider);
    }
    throw err;
  }
}

async function withRetry(fn, retries = 2, baseDelayMs = 150) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err?.response?.status;
      const retryable = !status || status >= 500 || status === 429 || err?.code === "ECONNABORTED";
      if (!retryable || attempt === retries) break;
      await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
    }
  }
  throw lastError;
}

module.exports = {
  CATALOG_DEADLINE_MS,
  CatalogUnavailableError,
  createRequestBudget,
  fetchWithBudget,
  withRetry,
};
