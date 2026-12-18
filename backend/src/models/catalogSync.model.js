const mongoose = require("mongoose");

const syncLockSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  lockedUntil: { type: Date, required: true },
  owner: { type: String, default: "worker" },
});

const syncLogSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["running", "success", "partial", "failed", "skipped"],
      required: true,
    },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, default: null },
    durationMs: { type: Number, default: 0 },
    playlists: [
      {
        slug: String,
        attempted: Number,
        matched: Number,
        failed: Number,
        retainedPrevious: Boolean,
        error: String,
      },
    ],
    error: { type: String, default: null },
  },
  { timestamps: true }
);

const CatalogSyncLock = mongoose.model("CatalogSyncLock", syncLockSchema);
const CatalogSyncLog = mongoose.model("CatalogSyncLog", syncLogSchema);

module.exports = { CatalogSyncLock, CatalogSyncLog };
