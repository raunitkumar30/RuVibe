import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY || "test_private_key";
process.env.NODE_ENV = "production";
process.env.FRONTEND_URL = "https://ruvibe.vercel.app";

const app = require("../src/app");
const musicModel = require("../src/models/music.model");
const musicApiService = require("../src/services/musicApi.service");
const { seedCatalogIfColdStart } = require("../src/services/coldStart.service");
const {
  migrateMusicTextIndex,
  needsTextIndexMigration,
} = require("../scripts/migrateMusicTextIndex");

describe("F17.1 Text Index, Multilingual Persistence & Migration Tests", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. music.model.js configures text index with default_language=none and language_override=searchLanguage", () => {
    const indexes = musicModel.schema.indexes();
    const textEntry = indexes.find(([fields]) => fields.title === "text" && fields.genre === "text");
    expect(textEntry).toBeDefined();
    const [fields, options] = textEntry;
    expect(fields).toEqual({ title: "text", genre: "text" });
    expect(options.default_language).toBe("none");
    expect(options.language_override).toBe("searchLanguage");
    expect(musicModel.schema.path("searchLanguage")).toBeUndefined();
  });

  it("2. Multilingual track documents (Hindi, Punjabi, English, Unknown) validate and persist without searchLanguage", async () => {
    for (const lang of ["Hindi", "Punjabi", "English", "Unknown"]) {
      const doc = new musicModel({
        title: `Test ${lang} Song`,
        genre: lang,
        language: lang,
        source: "jiosaavn",
        providerTrackId: `id_${lang}`,
        uri: "https://example.com/song.mp4",
      });
      await expect(doc.validate()).resolves.toBeUndefined();
      expect(doc.language).toBe(lang);
      expect(doc.toObject().searchLanguage).toBeUndefined();
    }

    vi.spyOn(musicModel, "countDocuments").mockResolvedValue(0);
    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([
      {
        _id: "global_hi_1",
        providerTrackId: "hi_1",
        title: "Tum Hi Ho",
        artist: "Arijit Singh",
        genre: "Hindi",
        uri: "https://example.com/hi.mp4",
        duration: 240,
      },
    ]);
    const upsertSpy = vi.spyOn(musicModel, "findOneAndUpdate").mockResolvedValue({});

    const res = await seedCatalogIfColdStart();
    expect(res.seeded).toBeGreaterThan(0);
    expect(upsertSpy).toHaveBeenCalled();
    const setPayload = upsertSpy.mock.calls[0][1].$set;
    expect(["Hindi", "Punjabi", "English", "Unknown"]).toContain(setPayload.language);
    expect(setPayload.searchLanguage).toBeUndefined();
  });

  it("3. migrateMusicTextIndex dry-run detects conflict without dropping or creating indexes", async () => {
    const fakeCollection = {
      indexes: vi.fn().mockResolvedValue([
        { name: "_id_", key: { _id: 1 } },
        { name: "source_1_providerTrackId_1", key: { source: 1, providerTrackId: 1 } },
        {
          name: "title_text_genre_text",
          key: { _fts: "text", _ftsx: 1 },
          weights: { genre: 1, title: 1 },
          default_language: "english",
          language_override: "language",
        },
      ]),
      dropIndex: vi.fn(),
      createIndex: vi.fn(),
    };

    const result = await migrateMusicTextIndex(fakeCollection, {
      execute: false,
      logger: { log: () => {} },
    });

    expect(result.action).toBe("would_migrate");
    expect(result.dryRun).toBe(true);
    expect(result.rollbackIndex.language_override).toBe("language");
    expect(fakeCollection.dropIndex).not.toHaveBeenCalled();
    expect(fakeCollection.createIndex).not.toHaveBeenCalled();
  });

  it("4. migrateMusicTextIndex execute recreates ONLY conflicting text index and is idempotent", async () => {
    const store = [
      { name: "_id_", key: { _id: 1 } },
      { name: "source_1_providerTrackId_1", key: { source: 1, providerTrackId: 1 } },
      {
        name: "title_text_genre_text",
        key: { _fts: "text", _ftsx: 1 },
        weights: { genre: 1, title: 1 },
        default_language: "english",
        language_override: "language",
      },
    ];

    const fakeCollection = {
      indexes: vi.fn(async () => [...store]),
      dropIndex: vi.fn(async (name) => {
        const idx = store.findIndex((i) => i.name === name);
        if (idx >= 0) store.splice(idx, 1);
      }),
      createIndex: vi.fn(async (_key, opts) => {
        store.push({
          name: opts.name,
          key: { _fts: "text", _ftsx: 1 },
          weights: opts.weights,
          default_language: opts.default_language,
          language_override: opts.language_override,
        });
      }),
    };

    const first = await migrateMusicTextIndex(fakeCollection, {
      execute: true,
      logger: { log: () => {} },
    });
    expect(first.action).toBe("migrated");
    expect(fakeCollection.dropIndex).toHaveBeenCalledWith("title_text_genre_text");
    expect(store.some((i) => i.name === "source_1_providerTrackId_1")).toBe(true);
    expect(needsTextIndexMigration(store.find((i) => i.name === "title_text_genre_text"))).toBe(false);

    const second = await migrateMusicTextIndex(fakeCollection, {
      execute: true,
      logger: { log: () => {} },
    });
    expect(second.action).toBe("noop");
    expect(fakeCollection.dropIndex).toHaveBeenCalledTimes(1);
  });

  it("5. Production CORS allows https://ruvibe.vercel.app with credentials and /api/health returns 200", async () => {
    const allowedRes = await request(app)
      .get("/api/health")
      .set("Origin", "https://ruvibe.vercel.app");
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.body.status).toBe("ok");
    expect(allowedRes.headers["access-control-allow-origin"]).toBe("https://ruvibe.vercel.app");
    expect(allowedRes.headers["access-control-allow-credentials"]).toBe("true");

    const blockedRes = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blockedRes.status).toBe(500);
    expect(blockedRes.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
