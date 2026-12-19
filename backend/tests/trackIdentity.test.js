import { it, expect, vi, afterEach } from "vitest";
import request from "supertest";
process.env.JWT_SECRET = "test-only-ruvibe-identity";
process.env.IMAGEKIT_PRIVATE_KEY = "test-only";
const app = require("../src/app");
const music = require("../src/models/music.model");
const playlists = require("../src/models/playlist.model");
const api = require("../src/services/musicApi.service");
const service = require("../src/services/playlist.service");
const { CatalogSyncLock } = require("../src/models/catalogSync.model");
const { migrateMusicTextIndex } = require("../scripts/migrateMusicTextIndex");
const axios = require("axios");
const saved = "507f1f77bcf86cd799439011";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

it.each([
  ["album_song_ltwjecWd", "ltwjecWd"],
  ["album_song_05d1HMpC", "05d1HMpC"],
  ["album_song_AR6R0b6-", "AR6R0b6-"],
  ["album_song_C9_s3NUf", "C9_s3NUf"],
  ["global_99", "99"], ["chart_a_b", "a_b"], ["jiosaavn_z-", "z-"],
])("resolves %s via the playback route", async (id, expected) => {
  const lookup = vi.spyOn(api, "getTrackById").mockResolvedValue({ uri: "https://example.org/audio" });
  await request(app).get("/api/music/playback/" + id).expect(200);
  expect(lookup).toHaveBeenCalledWith(expected);
});

it("supports previously saved prefixed album IDs", async () => {
  vi.spyOn(music, "findById").mockResolvedValue({ _id: saved, source: "jiosaavn", providerTrackId: "album_song_A_b-" });
  const lookup = vi.spyOn(api, "getTrackById").mockResolvedValue({ uri: "https://example.org/audio" });
  const res = await request(app).get("/api/music/playback/" + saved).expect(200);
  expect(lookup).toHaveBeenCalledWith("A_b-");
  expect(res.body.track._id).toBe(saved);
});

it("saves the provider ID separately from the playlist row", async () => {
  vi.spyOn(playlists, "findOne").mockResolvedValue({});
  vi.spyOn(playlists, "findById").mockReturnValue({ populate: async () => ({}) });
  vi.spyOn(playlists, "updateOne").mockResolvedValue({ modifiedCount: 1 });
  const upsert = vi.spyOn(music, "findOneAndUpdate").mockResolvedValue({ _id: saved });
  await service.addMusicToPlaylist({ id: saved, userId: saved, payload: { musicId: "album_song_A_b-", uri: "https://example.org/x" } });
  expect(upsert.mock.calls[0][0]).toEqual({source:"jiosaavn", providerTrackId:"A_b-"});
});

it("opening one fresh playlist does not request a full sync", async () => {
  const lock = vi.spyOn(CatalogSyncLock, "findOneAndUpdate").mockResolvedValue(null);
  vi.spyOn(playlists, "findOne").mockReturnValue({ populate: async () => ({
    slug: "chill-mix", nextSyncAt: new Date(Date.now()+3600000), musics: []
  }) });
  await service.getDiscoverPlaylistBySlug("chill-mix");
  expect(lock).not.toHaveBeenCalled();
});

it("keeps iTunes previews out of the JioSaavn resolver", async () => {
  vi.stubEnv("ITUNES_API_URL", "https://itunes.apple.com/search");
  const other = vi.spyOn(api, "getTrackById").mockResolvedValue(null);
  vi.spyOn(axios, "get").mockResolvedValue({data:{results:[{trackId:42, previewUrl:"https://example.org/preview"}]}});
  const res = await request(app).get("/api/music/playback/itunes_42").expect(200);
  expect(res.body.track).toMatchObject({source:"itunes", playbackType:"preview", isPreview:true});
  expect(other).not.toHaveBeenCalled();
});

it("refuses a custom compound index before dropping anything", async () => {
  const collection = { indexes: async () => [{name:"custom",key:{owner:1,_fts:"text",_ftsx:1},weights:{title:1,genre:1}}], dropIndex: vi.fn() };
  await expect(migrateMusicTextIndex(collection,{execute:true})).rejects.toThrow("Unexpected");
  expect(collection.dropIndex).not.toHaveBeenCalled();
});
