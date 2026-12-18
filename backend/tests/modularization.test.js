import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY =
  process.env.IMAGEKIT_PRIVATE_KEY || "test_imagekit_private_key";
process.env.NODE_ENV = "test";

const app = require("../src/app");
const musicApiService = require("../src/services/musicApi.service");
const musicModel = require("../src/models/music.model");
const albumModel = require("../src/models/album.model");
const { dedupeTracks } = require("../src/utils/deduplicator");
const { parsePagination } = require("../src/utils/pagination");
const { escapeRegex, cleanHtml, isObjectId } = require("../src/utils/sanitization");

const artistToken = jwt.sign(
  { id: "507f1f77bcf86cd799439011", role: "artist" },
  process.env.JWT_SECRET
);

describe("F16.3 Modularization Characterization Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("1. dedupeTracks removes duplicate tracks across compilations by normalized key", () => {
    const result = dedupeTracks([
      { _id: "1", title: "Midnight Echo (From OST)", duration: 210 },
      { _id: "2", title: "Midnight Echo", duration: 211 },
      { _id: "3", title: "Sunrise", duration: 180 },
    ]);
    expect(result).toHaveLength(2);
    expect(result.map((t) => t._id)).toEqual(["1", "3"]);
  });

  it("2. parsePagination clamps page and limit bounds safely", () => {
    expect(parsePagination({ page: "-3", limit: "200" }, { maxLimit: 50 })).toEqual({
      page: 1,
      limit: 50,
      skip: 0,
    });
    expect(parsePagination({ page: "3", limit: "10" })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
    });
  });

  it("3. sanitization helpers escape regex, decode HTML entities, and validate ObjectIds", () => {
    expect(escapeRegex("a+b*(c)?")).toBe("a\\+b\\*\\(c\\)\\?");
    expect(cleanHtml("Tom &amp; Jerry &#039;OST&#039;")).toBe("Tom & Jerry 'OST'");
    expect(isObjectId("507f1f77bcf86cd799439011")).toBe(true);
    expect(isObjectId("global_123")).toBe(false);
  });

  it("4. GET /api/music/podcasts and /radio-stations return preserved contracts", async () => {
    vi.spyOn(musicApiService, "searchPodcasts").mockResolvedValue([
      { _id: "pod_1", title: "Tech Talk", isPodcast: true },
    ]);
    vi.spyOn(musicApiService, "getRadioStations").mockResolvedValue([
      { _id: "radio_1", title: "Lo-Fi FM", isRadio: true },
    ]);

    const podRes = await request(app).get("/api/music/podcasts?q=tech");
    expect(podRes.status).toBe(200);
    expect(podRes.body.episodes).toHaveLength(1);

    const radioRes = await request(app).get("/api/music/radio-stations?q=lofi");
    expect(radioRes.status).toBe(200);
    expect(radioRes.body.stations).toHaveLength(1);
  });

  it("5. GET /api/music/albums returns 503 when upstream fails and no local albums exist", async () => {
    vi.spyOn(musicApiService, "fetchTopAlbums").mockRejectedValue(new Error("Timeout"));
    vi.spyOn(albumModel, "find").mockReturnValue({
      limit: () => ({
        select: () => ({
          populate: () => ({
            exec: async () => [],
          }),
        }),
      }),
    });

    const res = await request(app).get("/api/music/albums");
    expect(res.status).toBe(503);
    expect(res.body.catalogStatus).toBe("unavailable");
  });

  it("6. GET /api/music/analytics aggregates artist plays and likes", async () => {
    vi.spyOn(musicModel, "find").mockReturnValue({
      sort: async () => [
        { _id: "m1", title: "Track A", playCount: 10, likesCount: 4, genre: "Pop" },
        { _id: "m2", title: "Track B", playCount: 5, likesCount: 2, genre: "Indie" },
      ],
    });

    const res = await request(app)
      .get("/api/music/analytics")
      .set("Cookie", [`token=${artistToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.totalTracks).toBe(2);
    expect(res.body.totalPlays).toBe(15);
    expect(res.body.totalLikes).toBe(6);
    expect(res.body.topTrack.title).toBe("Track A");
  });
});
