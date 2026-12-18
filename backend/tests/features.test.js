import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY || "test_private_key";
process.env.IMAGEKIT_PUBLIC_KEY = process.env.IMAGEKIT_PUBLIC_KEY || "test_public_key";
process.env.IMAGEKIT_URL_ENDPOINT = process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/test";

const app = require("../src/app");
const userModel = require("../src/models/user.model");
const musicModel = require("../src/models/music.model");
const playlistModel = require("../src/models/playlist.model");
const musicApiService = require("../src/services/musicApi.service");

describe("RuVibe Backend Steps 1-4 Regression Tests", () => {
  let listenerToken;
  let artistToken;

  beforeAll(() => {
    listenerToken = jwt.sign(
      { id: "507f1f77bcf86cd799439011", role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    artistToken = jwt.sign(
      { id: "507f1f77bcf86cd799439012", role: "artist" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. GET /api/health returns 200 ok without crashing", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(typeof res.body.dbConnected).toBe("boolean");
  });

  it("2. GET /api/music/playback/:musicId resolves playable external track", async () => {
    vi.spyOn(musicApiService, "getTrackById").mockResolvedValue({
      _id: "jiosaavn_abc",
      title: "Test Song",
      uri: "https://aac.saavncdn.com/test.mp4",
      isPreview: false,
    });

    const res = await request(app).get("/api/music/playback/chart_abc");
    expect(res.status).toBe(200);
    expect(res.body.track.isPlayable).toBe(true);
    expect(res.body.track.playbackType).toBe("full");
  });

  it("3. PATCH & DELETE /api/playlists/:id update and delete user playlists", async () => {
    const playlistId = "507f1f77bcf86cd799439021";
    vi.spyOn(playlistModel, "findOneAndUpdate").mockResolvedValue({
      _id: playlistId,
      name: "Renamed Mix",
    });
    const patchRes = await request(app)
      .patch(`/api/playlists/${playlistId}`)
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ name: "Renamed Mix" });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.playlist.name).toBe("Renamed Mix");

    vi.spyOn(playlistModel, "findOneAndDelete").mockResolvedValue({ _id: playlistId });
    const delRes = await request(app)
      .delete(`/api/playlists/${playlistId}`)
      .set("Authorization", `Bearer ${listenerToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.playlistId).toBe(playlistId);
  });

  it("4. POST /api/music/:musicId/like supports idempotent liked=true and liked=false", async () => {
    const update = vi.spyOn(userModel, "findOneAndUpdate").mockResolvedValueOnce({
      likedSongs: [{ _id: "chart_1", title: "Track 1" }],
    });

    const likeRes = await request(app)
      .post("/api/music/chart_1/like")
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ liked: true, title: "Track 1", uri: "https://example.com/1.mp3" });

    expect(likeRes.status).toBe(200);
    expect(likeRes.body.isLiked).toBe(true);

    update.mockResolvedValueOnce({ likedSongs: [] });
    const unlikeRes = await request(app)
      .post("/api/music/chart_1/like")
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ liked: false });

    expect(unlikeRes.status).toBe(200);
    expect(unlikeRes.body.isLiked).toBe(false);
    expect(unlikeRes.body.likedSongs).toEqual([]);
  });

  it("5. POST /api/music/:musicId/play records listening history and increments playCount", async () => {
    const trackId = "507f1f77bcf86cd799439031";
    const incSpy = vi.spyOn(musicModel, "updateOne").mockResolvedValue({ modifiedCount: 1 });
    vi.spyOn(userModel, "findById").mockReturnValue({
      select: vi.fn().mockResolvedValue({ listeningHistory: [] }),
    });
    const histSpy = vi.spyOn(userModel, "updateOne").mockResolvedValue({ modifiedCount: 1 });

    const res = await request(app)
      .post(`/api/music/${trackId}/play`)
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ title: "Midnight Drive", artist: "Artist A", uri: "https://example.com/a.mp3" });

    expect(res.status).toBe(200);
    expect(incSpy).toHaveBeenCalled();
    expect(histSpy).toHaveBeenCalled();
    expect(res.body.entry.playCount).toBe(1);
    expect(res.body.historyCount).toBe(1);
  });

  it("6. GET /api/music/analytics aggregates artist upload plays and likes", async () => {
    vi.spyOn(musicModel, "find").mockReturnValue({
      sort: vi.fn().mockResolvedValue([
        { _id: "1", title: "Hit Song", playCount: 42, likes: ["u1", "u2"], genre: "Pop" },
        { _id: "2", title: "B-Side", playCount: 8, likes: ["u1"], genre: "Pop" },
      ]),
    });

    const res = await request(app)
      .get("/api/music/analytics")
      .set("Authorization", `Bearer ${artistToken}`);

    expect(res.status).toBe(200);
    expect(res.body.totalTracks).toBe(2);
    expect(res.body.totalPlays).toBe(50);
    expect(res.body.totalLikes).toBe(3);
    expect(res.body.topTrack.title).toBe("Hit Song");
  });

  it("7. GET /api/music/radio-queue/:musicId excludes seed track", async () => {
    vi.spyOn(musicApiService, "getSimilarTracks").mockResolvedValue([
      { _id: "chart_seed", title: "Seed", uri: "https://example.com/s.mp3" },
      { _id: "chart_next", title: "Similar", uri: "https://example.com/n.mp3" },
    ]);

    const res = await request(app).get("/api/music/radio-queue/chart_seed?artist=Arijit&title=Seed");
    expect(res.status).toBe(200);
    expect(res.body.tracks).toHaveLength(1);
    expect(res.body.tracks[0]._id).toBe("chart_next");
  });

  it("8. POST /api/playlists/ai-generate creates an AI mix without saving when saveToLibrary=false", async () => {
    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([
      { _id: "global_1", title: "Chill Track", artist: "Artist", uri: "https://example.com/c.mp3" },
    ]);

    const res = await request(app)
      .post("/api/playlists/ai-generate")
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ mood: "Chill", genres: ["Lo-Fi"], saveToLibrary: false });

    expect(res.status).toBe(200);
    expect(res.body.playlist.source).toBe("ai");
    expect(res.body.tracks).toHaveLength(1);
  });

  it("9. GET /api/music distinguishes 503 unavailable vs 200 partial catalog status", async () => {
    vi.spyOn(musicApiService, "fetchLiveTopCharts").mockRejectedValue(
      new musicApiService.CatalogUnavailableError("Upstream timeout")
    );
    const emptyChain = { limit: vi.fn().mockReturnThis(), populate: vi.fn().mockResolvedValue([]) };
    vi.spyOn(musicModel, "find").mockReturnValueOnce(emptyChain);

    const outRes = await request(app).get("/api/music?page=1&limit=15");
    expect(outRes.status).toBe(503);
    expect(outRes.body.catalogStatus).toBe("unavailable");

    const localChain = {
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockResolvedValue([{ _id: "loc1", title: "Local", artistName: "Me", uri: "https://ex/1.mp3" }]),
    };
    vi.spyOn(musicModel, "find").mockReturnValueOnce(localChain);

    const partRes = await request(app).get("/api/music?page=1&limit=15");
    expect(partRes.status).toBe(200);
    expect(partRes.body.catalogStatus).toBe("partial");
    expect(partRes.body.degraded).toBe(true);
    expect(partRes.body.musics).toHaveLength(1);
  });

  it("10. PATCH /api/auth/profile updates username and validates avatar URL", async () => {
    const fakeUser = {
      _id: "507f1f77bcf86cd799439011",
      username: "oldname",
      email: "user@example.com",
      role: "user",
      avatar: "",
      preferences: { genres: [], languages: [], artists: [] },
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(userModel, "findById").mockResolvedValue(fakeUser);
    vi.spyOn(userModel, "findOne").mockResolvedValue(null);

    const res = await request(app)
      .patch("/api/auth/profile")
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({ username: "newname", avatar: "https://example.com/avatar.png" });

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("newname");
    expect(res.body.user.avatar).toBe("https://example.com/avatar.png");
    expect(fakeUser.save).toHaveBeenCalled();
  });

  it("11. PATCH /api/auth/preferences saves genres, languages, and artists", async () => {
    vi.spyOn(userModel, "findByIdAndUpdate").mockResolvedValue({
      preferences: {
        genres: ["Indie", "Lo-Fi"],
        languages: ["Hindi"],
        artists: ["Arijit Singh"],
      },
    });

    const res = await request(app)
      .patch("/api/auth/preferences")
      .set("Authorization", `Bearer ${listenerToken}`)
      .send({
        genres: ["Indie", "Lo-Fi", "Indie"],
        languages: ["Hindi"],
        artists: ["Arijit Singh"],
      });

    expect(res.status).toBe(200);
    expect(res.body.preferences.genres).toEqual(["Indie", "Lo-Fi"]);
    expect(res.body.preferences.languages).toEqual(["Hindi"]);
  });

  it("12. POST /api/auth/forgot-password & reset-password complete full reset flow", async () => {
    const fakeUser = {
      email: "user@example.com",
      resetPasswordToken: null,
      resetPasswordExpires: null,
      password: "old",
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(userModel, "findOne")
      .mockResolvedValueOnce(fakeUser)
      .mockResolvedValueOnce(fakeUser);

    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "user@example.com" });

    expect(forgotRes.status).toBe(200);
    expect(typeof forgotRes.body.resetToken).toBe("string");
    expect(fakeUser.resetPasswordToken).toBeTruthy();

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: forgotRes.body.resetToken, newPassword: "newsecret123" });

    expect(resetRes.status).toBe(200);
    expect(fakeUser.resetPasswordToken).toBeNull();
    expect(fakeUser.password).not.toBe("old");
  });
});
