function parsePagination(query = {}, { defaultPage = 1, defaultLimit = 15, maxLimit = 50 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || defaultPage);
  const rawLimit = parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

module.exports = {
  parsePagination,
};
