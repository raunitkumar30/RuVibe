import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY || "test_private_key";
process.env.IMAGEKIT_PUBLIC_KEY = process.env.IMAGEKIT_PUBLIC_KEY || "test_public_key";
process.env.IMAGEKIT_URL_ENDPOINT = process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/test";

const axios = require("axios");
const app = require("../src/app");
const userModel = require("../src/models/user.model");
const musicModel = require("../src/models/music.model");
const playlistModel = require("../src/models/playlist.model");
const { CatalogSyncLock, CatalogSyncLog } = require("../src/models/catalogSync.model");
const musicApiService = require("../src/services/musicApi.service");
const curatedSync = require("../src/services/curatedSync.service");

describe("F0 MongoDB Curation Engine & Playback Resolution Tests", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.ENABLE_EXTERNAL_DISCOVERY;
  });

  it("1. Skips sync cleanly when distributed lock is already held", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockRejectedValue({ code: 11000 });
    const logSpy = vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    const releaseSpy = vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    const countSpy = vi.spyOn(musicModel, "countDocuments");

    const res = await curatedSync.syncAllCuratedPlaylists();
    expect(res).toEqual({ status: "skipped", playlists: [] });
    expect(countSpy).not.toHaveBeenCalled();
    expect(logSpy.mock.calls[0][0].status).toBe("skipped");
    expect(releaseSpy).not.toHaveBeenCalled();
  });

  it("2. Curates all 7 playlists directly from MongoDB aggregation without external calls when catalog is warm", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue({ _id: "curated_catalog_sync" });
    vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    const logSpy = vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(musicModel, "countDocuments").mockResolvedValue(25);
    const axiosSpy = vi.spyOn(axios, "get");

    vi.spyOn(musicModel, "aggregate").mockResolvedValue([
      { _id: "507f1f77bcf86cd799439099", coverArt: "https://example.com/1.jpg" },
      { _id: "507f1f77bcf86cd799439099", coverArt: "https://example.com/1.jpg" }, // duplicate
    ]);

    const playlistUpsertSpy = vi.spyOn(playlistModel, "findOneAndUpdate").mockResolvedValue({});

    const stats = await curatedSync.syncAllCuratedPlaylists();
    expect(axiosSpy).not.toHaveBeenCalled();
    expect(stats).toHaveLength(curatedSync.CURATED_DEFS.length);
    expect(stats[0].matched).toBe(1);
    expect(playlistUpsertSpy).toHaveBeenCalledTimes(curatedSync.CURATED_DEFS.length);
    const updatePayload = playlistUpsertSpy.mock.calls[0][1].$set;
    expect(updatePayload.source).toBe("ruvibe");
    expect(updatePayload.lastSyncedAt).toBeInstanceOf(Date);
    expect(updatePayload.nextSyncAt).toBeInstanceOf(Date);
    expect(logSpy.mock.calls[0][0].status).toBe("success");
  });

  it("3. Retains existing playlists and logs failure when MongoDB curation finds zero playable tracks", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue({ _id: "curated_catalog_sync" });
    vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    const logSpy = vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(musicModel, "countDocuments").mockResolvedValue(0);
    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([]);
    vi.spyOn(musicModel, "aggregate").mockResolvedValue([]);
    const playlistUpsertSpy = vi.spyOn(playlistModel, "findOneAndUpdate");

    await expect(curatedSync.syncAllCuratedPlaylists()).rejects.toThrow(/retained/i);
    expect(playlistUpsertSpy).not.toHaveBeenCalled();
    expect(logSpy.mock.calls[0][0].status).toBe("failed");
    expect(logSpy.mock.calls[0][0].playlists[0].retainedPrevious).toBe(true);
  });

  it("4. GET /api/playlists/sync-logs returns recent sync logs", async () => {
    vi.spyOn(CatalogSyncLog, "find").mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([{ status: "success", durationMs: 420 }]),
    });

    const res = await request(app).get("/api/playlists/sync-logs?limit=5");
    expect(res.status).toBe(200);
    expect(res.body.logs).toHaveLength(1);
    expect(res.body.logs[0].status).toBe("success");
  });

  it("5. GET /api/music/playback/:musicId resolves fresh URL for saved JioSaavn doc and rejects legacy", async () => {
    const savedId = "507f1f77bcf86cd799439051";
    vi.spyOn(musicModel, "findById").mockResolvedValueOnce({
      _id: savedId,
      source: "jiosaavn",
      providerTrackId: "js_fresh_1",
      metadataSource: "ruvibe",
      artistId: "art_1",
      albumId: "album_1",
      isUploaded: false,
      uri: "https://stale.example.com/old.mp4",
    });
    vi.spyOn(musicApiService, "getTrackById").mockResolvedValueOnce({
      _id: "jiosaavn_js_fresh_1",
      source: "jiosaavn",
      providerTrackId: "js_fresh_1",
      title: "Fresh Song",
      artist: "Artist A",
      artistId: "art_1",
      album: "Album 1",
      albumId: "album_1",
      uri: "https://fresh.example.com/new.mp4",
      duration: 215,
      isPreview: false,
    });

    const freshRes = await request(app).get(`/api/music/playback/${savedId}`);
    expect(freshRes.status).toBe(200);
    expect(freshRes.body.track._id).toBe(savedId);
    expect(freshRes.body.track.uri).toBe("https://fresh.example.com/new.mp4");
    expect(freshRes.body.track.artistId).toBe("art_1");
    expect(freshRes.body.track.albumId).toBe("album_1");
    expect(freshRes.body.track.metadataSource).toBe("ruvibe");
    expect(freshRes.body.track.isPlayable).toBe(true);

    vi.spyOn(musicModel, "findById").mockResolvedValueOnce({
      _id: "507f1f77bcf86cd799439052",
      source: "legacy",
      isUploaded: false,
      uri: "https://expired.example.com/legacy.mp4",
    });
    const legacyRes = await request(app).get("/api/music/playback/507f1f77bcf86cd799439052");
    expect(legacyRes.status).toBe(404);
    expect(legacyRes.body.isPlayable).toBe(false);
    expect(legacyRes.body.playbackType).toBe("unavailable");
  });

  it("6. POST /api/music/:musicId/skip increments skipCount for MongoDB tracks", async () => {
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439011", role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const trackId = "507f1f77bcf86cd799439088";
    const skipSpy = vi.spyOn(musicModel, "updateOne").mockResolvedValue({ modifiedCount: 1 });

    const res = await request(app)
      .post(`/api/music/${trackId}/skip`)
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "user_skip" });

    expect(res.status).toBe(200);
    expect(res.body.recorded).toBe(true);
    expect(skipSpy).toHaveBeenCalledWith({ _id: trackId }, { $inc: { skipCount: 1 } });
  });

  it("7. Ignores playback failures and automatic skips on POST /api/music/:musicId/skip", async () => {
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439011", role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    const trackId = "507f1f77bcf86cd799439088";
    const skipSpy = vi.spyOn(musicModel, "updateOne");

    for (const reason of ["playback_failed", "auto", "error", "unavailable"]) {
      const res = await request(app)
        .post(`/api/music/${trackId}/skip`)
        .set("Authorization", `Bearer ${token}`)
        .send({ reason });
      expect(res.status).toBe(200);
      expect(res.body.recorded).toBe(false);
    }
    expect(skipSpy).not.toHaveBeenCalled();
  });

  it("8. Cold-start seeding checks per-genre/mood coverage and 7-day trending uses recent7dScore", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue({ _id: "curated_catalog_sync" });
    vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(playlistModel, "findOneAndUpdate").mockResolvedValue({});

    // Simulate trending & new-releases already having 10 tracks, while bollywood/chill/etc. have 0
    vi.spyOn(musicModel, "countDocuments").mockImplementation(async (filter) =>
      filter?.$or ? 0 : 10
    );
    const searchSpy = vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([
      {
        _id: "global_seed1",
        providerTrackId: "seed1",
        title: "Chill Song",
        artist: "Artist",
        uri: "https://example.com/chill.mp4",
        genre: "Acoustic",
      },
    ]);
    vi.spyOn(musicModel, "findOneAndUpdate").mockResolvedValue({ _id: "507f1f77bcf86cd799439091" });
    const aggSpy = vi.spyOn(musicModel, "aggregate").mockResolvedValue([
      { _id: "507f1f77bcf86cd799439091", coverArt: "" },
    ]);

    await curatedSync.syncAllCuratedPlaylists();

    // Only the 5 missing genre/mood collections should be seeded (not trending-on-ruvibe or new-releases)
    expect(searchSpy).toHaveBeenCalledTimes(5);
    // Trending aggregation pipeline should project recent7dScore and sort by it first
    const trendingPipeline = aggSpy.mock.calls[0][0];
    expect(trendingPipeline[1].$addFields.recent7dScore).toBeDefined();
    expect(Object.keys(trendingPipeline[2].$sort)[0]).toBe("recent7dScore");
  });

  it("9. Keeps likes and likesCount consistent on ObjectId tracks without Math.max", async () => {
    const userId = "507f1f77bcf86cd799439011";
    const trackId = "507f1f77bcf86cd799439077";
    const token = jwt.sign({ id: userId, role: "user" }, process.env.JWT_SECRET, { expiresIn: "1h" });

    vi.spyOn(userModel, "findOneAndUpdate")
      .mockResolvedValueOnce({ likedSongs: [{ _id: trackId }] })
      .mockResolvedValueOnce({ likedSongs: [] });
    const musicUpdateSpy = vi.spyOn(musicModel, "updateOne").mockResolvedValue({ modifiedCount: 1 });

    await request(app)
      .post(`/api/music/${trackId}/like`)
      .set("Authorization", `Bearer ${token}`)
      .send({ liked: true, title: "Sync Like", uri: "https://example.com/a.mp4" });

    expect(musicUpdateSpy).toHaveBeenCalledWith(
      { _id: trackId, likes: { $ne: userId } },
      { $addToSet: { likes: userId }, $inc: { likesCount: 1 } }
    );

    await request(app)
      .post(`/api/music/${trackId}/like`)
      .set("Authorization", `Bearer ${token}`)
      .send({ liked: false });

    expect(musicUpdateSpy).toHaveBeenCalledWith(
      { _id: trackId, likes: userId },
      { $pull: { likes: userId }, $inc: { likesCount: -1 } }
    );
  });

  it("10. 48-hour scheduler automatically triggers refresh when nextSyncAt has elapsed", async () => {
    vi.useFakeTimers();
    try {
      const past = new Date(Date.now() - 49 * 60 * 60 * 1000);
      vi.spyOn(playlistModel, "find").mockReturnValue({
        select: vi.fn().mockResolvedValue([
          { slug: "trending-on-ruvibe", lastSyncedAt: past, nextSyncAt: past },
        ]),
      });
      const lockSpy = vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockRejectedValue({ code: 11000 });
      vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});

      curatedSync.startCuratedScheduler(1000);
      await vi.advanceTimersByTimeAsync(1100);
      expect(lockSpy).toHaveBeenCalled();
    } finally {
      curatedSync.stopCuratedScheduler();
      vi.useRealTimers();
    }
  });

  it("11. Excludes legacy, unavailable and preview tracks and prefers unused tracks across playlists", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue({ _id: "curated_catalog_sync" });
    vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(musicModel, "countDocuments").mockResolvedValue(20);
    vi.spyOn(playlistModel, "findOneAndUpdate").mockResolvedValue({});

    const id1 = "507f1f77bcf86cd7994390a1";
    const id2 = "507f1f77bcf86cd7994390a2";
    const aggSpy = vi
      .spyOn(musicModel, "aggregate")
      .mockResolvedValueOnce([{ _id: id1, coverArt: "https://example.com/1.jpg" }])
      .mockResolvedValue([{ _id: id2, coverArt: "https://example.com/2.jpg" }]);

    await curatedSync.syncAllCuratedPlaylists();

    const firstPipeline = aggSpy.mock.calls[0][0];
    expect(firstPipeline[0].$match.source).toEqual({ $ne: "legacy" });
    expect(firstPipeline[0].$match.playbackType).toEqual({ $nin: ["unavailable", "preview"] });

    const secondPipeline = aggSpy.mock.calls[1][0];
    expect(secondPipeline[2].$sort.alreadyUsed).toBe(1);
    expect(secondPipeline[1].$addFields.alreadyUsed.$cond[0].$in[1].map(String)).toContain(id1);
  });

  it("12. GET /api/playlists/discover returns complete normalized track contract and filters non-full tracks", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockRejectedValue({ code: 11000 });
    vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(playlistModel, "find").mockReturnValue({
      populate: vi.fn().mockResolvedValue([
        {
          _id: "507f1f77bcf86cd7994390b1",
          slug: "trending-on-ruvibe",
          name: "Trending on RuVibe",
          isSystem: true,
          lastSyncedAt: new Date(),
          nextSyncAt: new Date(Date.now() + 86400000),
          musics: [
            {
              _id: "507f1f77bcf86cd7994390c1",
              title: "Full Track",
              artistName: "Artist One",
              artistId: "art_1",
              album: "Album One",
              albumId: "alb_1",
              coverArt: "https://example.com/c1.jpg",
              duration: 210,
              genre: "Pop",
              genres: ["Pop", "Hindi"],
              language: "Hindi",
              moods: ["Upbeat"],
              uri: "https://example.com/full.mp4",
              source: "jiosaavn",
              providerTrackId: "js_1",
              metadataSource: "ruvibe",
              playbackType: "full",
              isUploaded: false,
            },
            {
              _id: "507f1f77bcf86cd7994390c2",
              title: "Preview Track",
              uri: "https://example.com/prev.mp4",
              source: "jiosaavn",
              playbackType: "preview",
            },
            {
              _id: "507f1f77bcf86cd7994390c3",
              title: "Legacy Track",
              uri: "https://example.com/leg.mp4",
              source: "legacy",
              playbackType: "full",
            },
          ],
        },
      ]),
    });

    const res = await request(app).get("/api/playlists/discover");
    expect(res.status).toBe(200);
    expect(res.body.playlists).toHaveLength(1);
    const tracks = res.body.playlists[0].musics;
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toMatchObject({
      _id: "507f1f77bcf86cd7994390c1",
      title: "Full Track",
      artist: "Artist One",
      artistId: "art_1",
      album: "Album One",
      albumId: "alb_1",
      genres: ["Pop", "Hindi"],
      language: "Hindi",
      moods: ["Upbeat"],
      source: "jiosaavn",
      providerTrackId: "js_1",
      metadataSource: "ruvibe",
      playbackType: "full",
      isPlayable: true,
      isPreview: false,
      isUploaded: false,
    });
  });

  it("13. Cold-start seeding skips preview tracks and merges genres/moods with $addToSet", async () => {
    vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue({ _id: "curated_catalog_sync" });
    vi.spyOn(CatalogSyncLock, "updateOne").mockResolvedValue({});
    vi.spyOn(CatalogSyncLog, "create").mockResolvedValue({});
    vi.spyOn(playlistModel, "findOneAndUpdate").mockResolvedValue({});
    vi.spyOn(musicModel, "countDocuments").mockImplementation(async (filter) =>
      filter?.$or ? 10 : 0
    );

    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([
      {
        _id: "jiosaavn_prev1",
        providerTrackId: "prev1",
        title: "Preview Only",
        artist: "Artist P",
        uri: "https://example.com/p.mp4",
        isPreview: true,
      },
      {
        _id: "jiosaavn_full1",
        providerTrackId: "full1",
        title: "Full Song",
        artist: "Artist F",
        uri: "https://example.com/f.mp4",
        isPreview: false,
      },
    ]);
    const upsertSpy = vi.spyOn(musicModel, "findOneAndUpdate").mockResolvedValue({ _id: "507f1f77bcf86cd7994390d1" });
    vi.spyOn(musicModel, "aggregate").mockResolvedValue([{ _id: "507f1f77bcf86cd7994390d1", coverArt: "" }]);

    await curatedSync.syncAllCuratedPlaylists();

    // Only non-preview tracks should be upserted (2 collections: trending & new-releases)
    expect(upsertSpy).toHaveBeenCalledTimes(2);
    const updateArg = upsertSpy.mock.calls[0][1];
    expect(updateArg.$set.playbackType).toBe("full");
    expect(updateArg.$addToSet.genres.$each.length).toBeGreaterThan(0);
    expect(updateArg.$addToSet.moods.$each.length).toBeGreaterThan(0);
  });
});
