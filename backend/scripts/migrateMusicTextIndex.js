require("dotenv").config();
const mongoose = require("mongoose");

const TARGET_DEFAULT_LANGUAGE = "none";
const TARGET_LANGUAGE_OVERRIDE = "searchLanguage";

function isTextIndex(index) {
  return Boolean(index?.weights) || Object.values(index?.key || {}).includes("text");
}

function needsTextIndexMigration(index) {
  if (!isTextIndex(index)) return false;
  return (
    index.default_language !== TARGET_DEFAULT_LANGUAGE ||
    index.language_override !== TARGET_LANGUAGE_OVERRIDE
  );
}

function buildTextKeyFromIndex(index) {
  // Never turn a custom compound or partial index into a plain text index.
  const fields = Object.keys(index.weights || {}).sort().join(",");
  const compound = Object.keys(index.key || {}).some(
    (key) => !["_fts", "_ftsx", "title", "genre"].includes(key)
  );
  if (fields !== "genre,title" || compound || index.partialFilterExpression ||
      index.collation || index.hidden || index.unique || index.storageEngine) {
    throw new Error("Unexpected music text index. Inspect its definition manually before migration.");
  }
  return { title: "text", genre: "text" };
}

/**
 * Safely migrates only a conflicting MongoDB text index on `musics`.
 * Never drops collections, documents, or unrelated indexes.
 */
async function migrateMusicTextIndex(collection, { execute = false, logger = console } = {}) {
  const existingIndexes = await collection.indexes();
  const conflicting = existingIndexes.find(needsTextIndexMigration);

  if (!conflicting) {
    const alreadyCompliant = existingIndexes.find(isTextIndex);
    logger.log(
      alreadyCompliant
        ? `[migrateMusicTextIndex] Text index "${alreadyCompliant.name}" is already compliant.`
        : "[migrateMusicTextIndex] No existing text index found; creating compliant text index."
    );

    if (!alreadyCompliant && execute) {
      await collection.createIndex(
        { title: "text", genre: "text" },
        {
          default_language: TARGET_DEFAULT_LANGUAGE,
          language_override: TARGET_LANGUAGE_OVERRIDE,
        }
      );
      return { action: "created", dryRun: false, rollbackIndex: null };
    }

    return {
      action: alreadyCompliant ? "noop" : "would_create",
      dryRun: !execute,
      rollbackIndex: null,
    };
  }

  const keySpec = buildTextKeyFromIndex(conflicting);
  const rollbackIndex = {
    name: conflicting.name,
    key: keySpec,
    weights: conflicting.weights,
    default_language: conflicting.default_language || "english",
    language_override: conflicting.language_override || "language",
  };

  const newOptions = {
    name: conflicting.name,
    default_language: TARGET_DEFAULT_LANGUAGE,
    language_override: TARGET_LANGUAGE_OVERRIDE,
    ...(conflicting.weights ? { weights: conflicting.weights } : {}),
  };

  if (!execute) {
    logger.log("[migrateMusicTextIndex] DRY-RUN: Conflicting text index detected:");
    logger.log(JSON.stringify(rollbackIndex, null, 2));
    logger.log("[migrateMusicTextIndex] DRY-RUN: Would drop & recreate ONLY this text index with:");
    logger.log(JSON.stringify({ key: keySpec, options: newOptions }, null, 2));
    return {
      action: "would_migrate",
      dryRun: true,
      rollbackIndex,
      target: { key: keySpec, options: newOptions },
    };
  }

  logger.log("[migrateMusicTextIndex] Rollback definition preserved:");
  logger.log(JSON.stringify(rollbackIndex, null, 2));

  await collection.dropIndex(conflicting.name);
  try {
    await collection.createIndex(keySpec, newOptions);
  } catch (failure) {
    const { key, ...previousOptions } = rollbackIndex;
    try {
      await collection.createIndex(key, previousOptions);
    } catch (rollbackFailure) {
      throw new AggregateError([failure, rollbackFailure], "Index migration and rollback failed. Inspect musics indexes.");
    }
    throw failure;
  }

  logger.log(`[migrateMusicTextIndex] Successfully recreated text index "${conflicting.name}".`);
  return {
    action: "migrated",
    dryRun: false,
    rollbackIndex,
    target: { key: keySpec, options: newOptions },
  };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const execute = args.has("--execute") && !args.has("--dry-run");
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("Error: MONGO_URI environment variable is required.");
    process.exit(1);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    console.log("Target database:", mongoose.connection.name, "Collection: musics", execute ? "EXECUTE" : "DRY RUN");
    const collection = mongoose.connection.collection("musics");
    await migrateMusicTextIndex(collection, { execute });
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}

module.exports = {
  isTextIndex,
  needsTextIndexMigration,
  migrateMusicTextIndex,
};
