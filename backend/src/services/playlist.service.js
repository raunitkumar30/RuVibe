const { trackIdentity } = require("../utils/trackIdentity");
const playlistModel = require("../models/playlist.model");
const musicModel = require("../models/music.model");
const { isObjectId } = require("../utils/sanitization");
const {
  normalizeDiscoverPlaylist,
  normalizeDiscoverPlaylistSummary,
} = require("../utils/trackNormalizer");
const { triggerStaleRefresh } = require("./catalogSync.service");

async function createPlaylist({ userId, name, description }) {
  return playlistModel.create({
    name: String(name).trim().slice(0, 120),
    description: String(description || "").trim().slice(0, 400),
    user: userId,
    isSystem: false,
    source: "user",
    musics: [],
  });
}

async function getMyPlaylists(userId) {
  return playlistModel
    .find({ user: userId, isSystem: { $ne: true } })
    .populate("musics", "title coverArt duration uri artist artistName source providerTrackId playbackType")
    .sort({ updatedAt: -1 });
}

async function getPlaylistById({ id, userId }) {
  const playlist = await playlistModel
    .findOne({ _id: id, $or: [{ user: userId }, { isSystem: true }] })
    .populate({
      path: "musics",
      populate: { path: "artist", select: "username email" },
    });

  if (!playlist) {
    return { status: 404, body: { message: "Playlist not found or unauthorized" } };
  }

  return {
    status: 200,
    body: {
      message: "Playlist fetched successfully",
      playlist,
    },
  };
}

async function updatePlaylist({ id, userId, updates }) {
  const playlist = await playlistModel.findOneAndUpdate(
    { _id: id, user: userId, isSystem: { $ne: true } },
    { $set: updates },
    { returnDocument: "after" }
  );
  if (!playlist) {
    return { status: 404, body: { message: "Playlist not found or unauthorized" } };
  }

  return {
    status: 200,
    body: {
      message: "Playlist updated successfully",
      playlist,
    },
  };
}

async function deletePlaylist({ id, userId }) {
  const deleted = await playlistModel.findOneAndDelete({
    _id: id,
    user: userId,
    isSystem: { $ne: true },
  });
  if (!deleted) {
    return { status: 404, body: { message: "Playlist not found or unauthorized" } };
  }

  return {
    status: 200,
    body: {
      message: "Playlist deleted successfully",
      playlistId: id,
    },
  };
}

async function addMusicToPlaylist({ id, userId, payload }) {
  const { musicId, title, artist, uri, coverArt, duration, genre } = payload;

  const playlist = await playlistModel.findOne({
    _id: id,
    user: userId,
    isSystem: { $ne: true },
  });
  if (!playlist) {
    return { status: 404, body: { message: "Playlist not found or unauthorized" } };
  }

  let targetMusicId = isObjectId(musicId) ? musicId : null;

  if (!targetMusicId) {
    const { source: provider, providerTrackId: cleanProviderId } = trackIdentity(payload);
    if (provider === "itunes" && !/^\d+$/.test(cleanProviderId)) {
      return { status: 400, body: { message: "Invalid preview ID" } };
    }

    if (!cleanProviderId && !uri) {
      return { status: 400, body: { message: "Valid musicId or track details are required" } };
    }

    const cleanArtist =
      typeof artist === "object"
        ? artist?.username || artist?.name || "Artist"
        : artist || "Artist";

    const filter = cleanProviderId
      ? { source: provider, providerTrackId: cleanProviderId }
      : { uri };

    const savedMusic = await musicModel.findOneAndUpdate(
      filter,
      {
        $setOnInsert: {
          title: String(title || "Unknown Title").slice(0, 200),
          uri: String(uri || ""),
          source: provider,
          providerTrackId: cleanProviderId || undefined,
          playbackType: provider === "itunes" ? "preview" : uri ? "full" : "unavailable",
          artist: null,
          artistName: String(cleanArtist).slice(0, 100),
          isUploaded: false,
          coverArt:
            coverArt ||
            "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
          duration: Number(duration) || 0,
          genre: String(genre || "Pop").slice(0, 50),
        },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );
    targetMusicId = savedMusic._id;
  }

  const result = await playlistModel.updateOne(
    { _id: id, user: userId, musics: { $ne: targetMusicId } },
    { $addToSet: { musics: targetMusicId } }
  );

  if (!result.modifiedCount) {
    return { status: 400, body: { message: "Song is already in this playlist" } };
  }

  const updatedPlaylist = await playlistModel
    .findById(id)
    .populate("musics", "title artistName coverArt duration uri source providerTrackId playbackType");

  return {
    status: 200,
    body: {
      message: "Song added to playlist",
      playlist: updatedPlaylist,
    },
  };
}

async function removeMusicFromPlaylist({ id, musicId, userId }) {
  const playlist = await playlistModel.findOneAndUpdate(
    { _id: id, user: userId, isSystem: { $ne: true } },
    { $pull: { musics: musicId } },
    { returnDocument: "after" }
  );
  if (!playlist) {
    return { status: 404, body: { message: "Playlist not found or unauthorized" } };
  }

  return {
    status: 200,
    body: {
      message: "Song removed from playlist",
      musicId,
    },
  };
}

async function getDiscoverPlaylists({ summary = false } = {}) {
  const playlists = await playlistModel
    .find({ isSystem: true })
    .populate("musics");
  const autoPlaylists = playlists.filter((p) => p.source !== "manual");
  triggerStaleRefresh(autoPlaylists);

  const sorted = [
    ...playlists.filter((p) => p.source === "manual"),
    ...autoPlaylists,
  ];
  return sorted.map(
    summary ? normalizeDiscoverPlaylistSummary : normalizeDiscoverPlaylist
  );
}

async function getDiscoverPlaylistBySlug(slugOrId) {
  const query = isObjectId(slugOrId)
    ? { _id: slugOrId, isSystem: true }
    : { slug: slugOrId, isSystem: true };

  const playlist = await playlistModel.findOne(query).populate("musics");
  if (!playlist) {
    return { status: 404, body: { message: "Curated playlist not found" } };
  }
  if (playlist.source !== "manual") {
    triggerStaleRefresh([playlist], { completeCatalog: false });
  }
  return {
    status: 200,
    body: {
      playlist: normalizeDiscoverPlaylist(playlist),
    },
  };
}

module.exports = {
  createPlaylist,
  getMyPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addMusicToPlaylist,
  removeMusicFromPlaylist,
  getDiscoverPlaylists,
  getDiscoverPlaylistBySlug,
};
