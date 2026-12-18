const { CatalogSyncLock } = require("../models/catalogSync.model");

const LOCK_TTL_MS = 5 * 60 * 1000; // 5 minutes
const LOCK_ID = "curated_catalog_sync";

async function acquireSyncLock(owner = `pid_${process.pid}`) {
  const now = new Date();
  const lockedUntil = new Date(now.getTime() + LOCK_TTL_MS);
  try {
    const lock = await CatalogSyncLock.findOneAndUpdate(
      {
        _id: LOCK_ID,
        $or: [{ lockedUntil: { $lte: now } }, { lockedUntil: { $exists: false } }],
      },
      { $set: { lockedUntil, owner } },
      { upsert: true, returnDocument: "after" }
    );
    return Boolean(lock);
  } catch (err) {
    if (err?.code === 11000) return false;
    throw err;
  }
}

async function releaseSyncLock() {
  try {
    await CatalogSyncLock.updateOne(
      { _id: LOCK_ID },
      { $set: { lockedUntil: new Date(0) } }
    );
  } catch (err) {
    console.warn("Failed to release sync lock:", err.message);
  }
}

module.exports = {
  LOCK_TTL_MS,
  LOCK_ID,
  acquireSyncLock,
  releaseSyncLock,
};
