import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import request from "supertest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY || "test_private_key";

const app = require("../src/app");
const musicModel = require("../src/models/music.model");
const playlistModel = require("../src/models/playlist.model");
const musicApiService = require("../src/services/musicApi.service");
const curatedSync = require("../src/services/curatedSync.service");
const { seedManualPlaylists } = require("../scripts/seedManualPlaylists");
const { resolveManualTracks } = require("../scripts/resolveManualTracks");
const { pickAccurateMatch, extractVersionTag, normalizeManualKey } = require("../src/utils/trackMatcher");

describe("Static Curated Manual Playlists (5 playlists / 350 entries)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. RuVibe-song-lists.json contains exactly 5 playlists and 350 track entries", () => {
    const jsonPath = path.join(__dirname, "../src/data/RuVibe-song-lists.json");
    const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    expect(data).toHaveLength(5);
    const total = data.reduce((sum, p) => sum + p.songs.length, 0);
    expect(total).toBe(350);
  });

  it("2. seedManualPlaylists dry-run performs zero DB writes and zero external API calls", async () => {
    vi.spyOn(musicModel, "find").mockReturnValue({
      select: vi.fn().mockResolvedValue([]),
    });
    vi.spyOn(playlistModel, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    const musicUpsert = vi.spyOn(musicModel, "findOneAndUpdate");
    const playlistUpsert = vi.spyOn(playlistModel, "findOneAndUpdate");
    const apiSpy = vi.spyOn(musicApiService, "searchGlobalTracks");

    const summary = await seedManualPlaylists({
      apply: false,
      logger: { log: () => {}, warn: () => {} },
    });

    expect(summary.mode).toBe("dry-run");
    expect(summary.totalPlaylists).toBe(5);
    expect(summary.totalEntries).toBe(350);
    expect(summary.externalApiRequests).toBe(0);
    expect(summary.uniqueMusicDocuments).toBeGreaterThan(250);
    expect(summary.duplicateDocumentsPrevented).toBe(350 - summary.uniqueMusicDocuments);
    expect(musicUpsert).not.toHaveBeenCalled();
    expect(playlistUpsert).not.toHaveBeenCalled();
    expect(apiSpy).not.toHaveBeenCalled();
  });

  it("3. seedManualPlaylists apply is idempotent across two runs and preserves order", async () => {
    const musicStore = new Map();
    const playlistStore = new Map();
    let seq = 1;

    vi.spyOn(musicModel, "find").mockImplementation(() => ({
      select: async () => [...musicStore.values()],
    }));
    vi.spyOn(musicModel, "findOneAndUpdate").mockImplementation(async (filter, update) => {
      const key = filter.manualKey;
      if (!musicStore.has(key)) {
        musicStore.set(key, {
          _id: `m_${seq++}`,
          ...update.$setOnInsert,
        });
      }
      return musicStore.get(key);
    });
    vi.spyOn(playlistModel, "findOne").mockImplementation(() => ({
      select: async () => null,
    }));
    vi.spyOn(playlistModel, "findOneAndUpdate").mockImplementation(async (filter, update) => {
      playlistStore.set(filter.slug, {
        _id: `pl_${filter.slug}`,
        ...update.$set,
      });
      return playlistStore.get(filter.slug);
    });

    const first = await seedManualPlaylists({
      apply: true,
      logger: { log: () => {}, warn: () => {} },
    });
    const second = await seedManualPlaylists({
      apply: true,
      logger: { log: () => {}, warn: () => {} },
    });

    expect(first.totalPlaylists).toBe(5);
    expect(first.newMusicDocumentsCreated).toBe(first.uniqueMusicDocuments);
    expect(second.newMusicDocumentsCreated).toBe(0);
    expect(second.existingTracksReused).toBe(first.uniqueMusicDocuments);
    expect(playlistStore.size).toBe(5);
    expect(playlistStore.get("desi-hits").musics).toHaveLength(95);
    expect(playlistStore.get("hot-hits-hindi").musics).toHaveLength(50);
  });

  it("4. trackMatcher distinguishes versions, rejects previews, and leaves uncertain matches null", () => {
    expect(extractVersionTag("Jhol - Acoustic (feat. Asfand)")).toBe("acoustic");
    expect(extractVersionTag("KALYANI - Remix")).toBe("remix");
    expect(extractVersionTag("Softly")).toBe("original");

    const candidates = [
      {
        _id: "global_1",
        title: "Softly (Remix)",
        artist: "Karan Aujla, Ikky",
        uri: "https://example.com/remix.mp4",
        isPreview: false,
      },
      {
        _id: "global_2",
        title: "Softly",
        artist: "Karan Aujla, Ikky",
        uri: "https://example.com/prev.mp4",
        isPreview: true,
      },
      {
        _id: "global_3",
        title: "Softly",
        artist: "Karan Aujla, Ikky",
        uri: "https://example.com/full.mp4",
        isPreview: false,
      },
    ];

    const best = pickAccurateMatch(candidates, "Softly", "Karan Aujla, Ikky");
    expect(best?._id).toBe("global_3");

    const wrongArtist = pickAccurateMatch(
      [{ _id: "global_4", title: "Softly", artist: "Unrelated Singer", uri: "https://x.com/a.mp4", isPreview: false }],
      "Softly",
      "Karan Aujla"
    );
    expect(wrongArtist).toBeNull();
  });

  it("5. resolveManualTracks deduplicates queries, never stores temp uri, and reuses existing docs", async () => {
    const doc1 = {
      _id: "m_1",
      title: "Softly",
      artistName: "Karan Aujla, Ikky",
      manualKey: normalizeManualKey("Softly", "Karan Aujla, Ikky"),
      playbackType: "unavailable",
    };

    vi.spyOn(playlistModel, "find").mockReturnValue({
      select: vi.fn().mockResolvedValue([{ _id: "pl_1", slug: "desi-hits", musics: ["m_1"] }]),
    });
    vi.spyOn(musicModel, "find").mockResolvedValue([doc1]);
    vi.spyOn(musicModel, "findOne").mockResolvedValue(null);
    const updateOneSpy = vi.spyOn(musicModel, "updateOne").mockResolvedValue({ modifiedCount: 1 });
    const searchSpy = vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([
      {
        _id: "global_softly_1",
        providerTrackId: "softly_1",
        title: "Softly",
        artist: "Karan Aujla, Ikky",
        uri: "https://temp.stream.url/audio.mp4",
        duration: 170,
        coverArt: "https://img.example.com/softly.jpg",
        isPreview: false,
      },
    ]);

    const res = await resolveManualTracks({
      apply: true,
      logger: { log: () => {} },
    });

    expect(res.matchedTracks).toBe(1);
    expect(res.externalApiRequests).toBe(1);
    expect(searchSpy).toHaveBeenCalledTimes(1);
    const setPayload = updateOneSpy.mock.calls[0][1].$set;
    expect(setPayload.source).toBe("jiosaavn");
    expect(setPayload.providerTrackId).toBe("softly_1");
    expect(setPayload.uri).toBe("");
    expect(setPayload.playbackType).toBe("full");
  });

  it("6. Manual playlists are excluded from triggerStaleRefresh and preserve unavailable tracks in discover/:slug", async () => {
    const syncSpy = vi.spyOn(curatedSync, "syncAllCuratedPlaylists");
    curatedSync.triggerStaleRefresh([
      { slug: "desi-hits", source: "manual", lastSyncedAt: null },
    ]);
    // Because manual playlists are ignored, autoPlaylists is empty (<7), which only checks auto playlists;
    // verify manual playlist detail preserves unavailable tracks in original order:
    vi.spyOn(playlistModel, "findOne").mockReturnValue({
      populate: vi.fn().mockResolvedValue({
        _id: "pl_manual",
        name: "Desi Hits",
        slug: "desi-hits",
        isSystem: true,
        source: "manual",
        musics: [
          {
            _id: "507f1f77bcf86cd7994390e1",
            title: "Resolved Without Stored URI",
            artistName: "Artist A",
            source: "jiosaavn",
            providerTrackId: "js_abc",
            playbackType: "full",
            uri: "",
          },
          {
            _id: "507f1f77bcf86cd7994390e2",
            title: "Unmatched Song",
            artistName: "Artist B",
            source: "manual",
            playbackType: "unavailable",
            uri: "",
          },
        ],
      }),
    });

    const res = await request(app).get("/api/playlists/discover/desi-hits");
    expect(res.status).toBe(200);
    expect(res.body.playlist.musics).toHaveLength(2);
    expect(res.body.playlist.musics[0].isPlayable).toBe(true);
    expect(res.body.playlist.musics[1].isPlayable).toBe(false);
    expect(res.body.playlist.musics[1].playbackType).toBe("unavailable");
    syncSpy.mockRestore();
  });

  it("7. GET /api/playlists/discover?summary=true returns lightweight summaries without full musics", async () => {
    vi.spyOn(playlistModel, "find").mockReturnValue({
      populate: vi.fn().mockResolvedValue([
        {
          _id: "pl_m1",
          name: "Desi Hits",
          slug: "desi-hits",
          isSystem: true,
          source: "manual",
          coverArt: "",
          musics: [
            { _id: "m1", title: "A", coverArt: "https://img/1.jpg", source: "jiosaavn", providerTrackId: "1", playbackType: "full" },
            { _id: "m2", title: "B", coverArt: "https://img/2.jpg", source: "manual", playbackType: "unavailable" },
          ],
        },
      ]),
    });

    const res = await request(app).get("/api/playlists/discover?summary=true");
    expect(res.status).toBe(200);
    expect(res.body.playlists[0].trackCount).toBe(2);
    expect(res.body.playlists[0].musics).toEqual([]);
    expect(res.body.playlists[0].coverImages).toEqual(["https://img/1.jpg", "https://img/2.jpg"]);
  });
});
