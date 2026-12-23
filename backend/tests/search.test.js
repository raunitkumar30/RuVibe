import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_vitest";
process.env.IMAGEKIT_PRIVATE_KEY = process.env.IMAGEKIT_PRIVATE_KEY || "test_private_key";
process.env.IMAGEKIT_PUBLIC_KEY = process.env.IMAGEKIT_PUBLIC_KEY || "test_public_key";
process.env.IMAGEKIT_URL_ENDPOINT = process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/test";

const app = require("../src/app.js");
const musicModel = require("../src/models/music.model.js");
const albumModel = require("../src/models/album.model.js");
const playlistModel = require("../src/models/playlist.model.js");
const musicApiService = require("../src/services/musicApi.service.js");

describe("Unified Search API (/api/music/search)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
  });

  it("1. Returns musics, artists, albums, playlists, and hasMore with exact matches ranked first", async () => {
    const musicChain = {
      populate: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([
        {
          _id: "m_partial",
          title: "Saiyaara Remix",
          artistName: "DJ Test",
          isPlayable: true,
        },
        {
          _id: "m_exact",
          title: "Saiyaara",
          artistName: "Mohit Chauhan",
          isPlayable: true,
        },
      ]),
    };
    vi.spyOn(musicModel, "find").mockReturnValue(musicChain);
    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([]);
    vi.spyOn(musicApiService, "fetchTopArtists").mockResolvedValue({
      artists: [{ id: "art_1", name: "Arijit Singh" }],
    });
    vi.spyOn(musicApiService, "fetchTopAlbums").mockResolvedValue({
      albums: [{ _id: "album_1", title: "Saiyaara OST", artistName: "Mohit Chauhan" }],
    });

    const res = await request(app).get("/api/music/search?q=Saiyaara");

    expect(res.status).toBe(200);
    expect(res.body.musics).toHaveLength(2);
    expect(res.body.musics[0].title).toBe("Saiyaara");
    expect(res.body.artists).toHaveLength(1);
    expect(res.body.albums).toHaveLength(1);
    expect(Array.isArray(res.body.playlists)).toBe(true);
    expect(typeof res.body.hasMore).toBe("boolean");
  });

  it("2. Passes authenticated userId to include owner private playlists when DB is connected", async () => {
    const originalReadyState = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
    });

    const musicChain = {
      populate: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    const albumChain = {
      populate: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([]),
    };
    const playlistFindSpy = vi.spyOn(playlistModel, "find").mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([
        {
          _id: "pl_manual",
          slug: "desi-hits",
          name: "Desi Hits",
          isSystem: true,
          source: "manual",
          musics: [{ coverArt: "https://cdn.example.com/1.jpg" }],
        },
      ]),
    });

    vi.spyOn(musicModel, "find").mockReturnValue(musicChain);
    vi.spyOn(albumModel, "find").mockReturnValue(albumChain);
    vi.spyOn(musicApiService, "searchGlobalTracks").mockResolvedValue([]);
    vi.spyOn(musicApiService, "fetchTopArtists").mockResolvedValue({ artists: [] });
    vi.spyOn(musicApiService, "fetchTopAlbums").mockResolvedValue({ albums: [] });

    const token = jwt.sign({ id: "user_123", role: "user" }, process.env.JWT_SECRET);
    const res = await request(app)
      .get("/api/music/search?q=Desi%20Hits")
      .set("Authorization", `Bearer ${token}`);

    Object.defineProperty(mongoose.connection, "readyState", {
      value: originalReadyState,
      configurable: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.playlists).toHaveLength(1);
    expect(res.body.playlists[0].slug).toBe("desi-hits");
    expect(playlistFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        $and: expect.arrayContaining([
          expect.objectContaining({
            $or: expect.arrayContaining([{ user: "user_123" }, { isSystem: true }, { source: "manual" }]),
          }),
        ]),
      })
    );
  });
});
