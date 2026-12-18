const musicModel = require("../models/music.model");
const playlistModel = require("../models/playlist.model");
const userModel = require("../models/user.model");
const { isObjectId } = require("../utils/sanitization");
const { recordDailyEngagement } = require("./playback.service");

async function toggleLikeMusic({ musicId, userId, body = {} }) {
  let desiredLiked = typeof body?.liked === "boolean" ? body.liked : null;

  if (desiredLiked === null) {
    const user = await userModel.findById(userId).select("likedSongs");
    if (!user) {
      return { status: 404, body: { message: "User not found" } };
    }
    const existing = Array.isArray(user.likedSongs) ? user.likedSongs : [];
    const isAlreadyLiked = existing.some(
      (song) => (song?._id ? String(song._id) : String(song)) === musicId
    );
    desiredLiked = !isAlreadyLiked;
  }

  if (!desiredLiked) {
    const updatedUser = await userModel.findOneAndUpdate(
      { _id: userId },
      [
        {
          $set: {
            likedSongs: {
              $filter: {
                input: { $ifNull: ["$likedSongs", []] },
                as: "song",
                cond: {
                  $ne: [{ $ifNull: ["$$song._id", "$$song"] }, { $literal: musicId }],
                },
              },
            },
          },
        },
      ],
      { returnDocument: "after", select: "likedSongs", updatePipeline: true }
    );
    if (!updatedUser) {
      return { status: 404, body: { message: "User not found" } };
    }
    if (isObjectId(musicId)) {
      const decRes = await musicModel
        .updateOne({ _id: musicId, likes: userId }, { $pull: { likes: userId }, $inc: { likesCount: -1 } })
        .catch(() => null);
      if (decRes?.modifiedCount > 0) {
        await recordDailyEngagement(musicId, "likes", -1);
      }
    }
    return {
      status: 200,
      body: {
        message: "Removed from liked songs",
        isLiked: false,
        likedSongs: updatedUser.likedSongs || [],
      },
    };
  }

  const raw = body.song || body || {};
  const songDetails =
    raw && (raw.title || raw.uri)
      ? {
          _id: musicId,
          title: String(raw.title || "Unknown Title").slice(0, 200),
          uri: String(raw.uri || "").slice(0, 500),
          coverArt: String(raw.coverArt || "").slice(0, 500),
          duration: Number(raw.duration) || 0,
          genre: String(raw.genre || "Pop").slice(0, 50),
          artist:
            typeof raw.artist === "object"
              ? String(raw.artist?.username || raw.artist?.name || "Artist").slice(0, 100)
              : String(raw.artist || "Artist").slice(0, 100),
        }
      : { _id: musicId };

  const insertedUser = await userModel.findOneAndUpdate(
    {
      _id: userId,
      "likedSongs._id": { $ne: musicId },
      likedSongs: { $ne: musicId },
    },
    {
      $push: {
        likedSongs: {
          $each: [songDetails],
          $position: 0,
        },
      },
    },
    { returnDocument: "after", select: "likedSongs" }
  );

  if (insertedUser) {
    if (isObjectId(musicId)) {
      const incRes = await musicModel
        .updateOne(
          { _id: musicId, likes: { $ne: userId } },
          { $addToSet: { likes: userId }, $inc: { likesCount: 1 } }
        )
        .catch(() => null);
      if (incRes?.modifiedCount > 0) {
        await recordDailyEngagement(musicId, "likes", 1);
      }
    }
    return {
      status: 200,
      body: {
        message: "Added to liked songs",
        isLiked: true,
        likedSongs: insertedUser.likedSongs || [],
      },
    };
  }

  const existingUser = await userModel.findById(userId).select("likedSongs");
  if (!existingUser) {
    return { status: 404, body: { message: "User not found" } };
  }
  return {
    status: 200,
    body: {
      message: "Added to liked songs",
      isLiked: true,
      likedSongs: existingUser.likedSongs || [],
    },
  };
}

async function getLikedMusics(userId) {
  const user = await userModel.findById(userId);
  if (!user) {
    return { status: 404, body: { message: "User not found" } };
  }
  const songs = Array.isArray(user.likedSongs) ? user.likedSongs : [];
  return {
    status: 200,
    body: {
      likedSongs: songs,
      musics: songs,
    },
  };
}

async function getListeningHistory(userId) {
  const user = await userModel.findById(userId).select("listeningHistory");
  if (!user) {
    return { status: 404, body: { message: "User not found" } };
  }
  return {
    status: 200,
    body: {
      history: Array.isArray(user.listeningHistory) ? user.listeningHistory : [],
    },
  };
}

async function getUserLibrary(userId) {
  const user = await userModel
    .findById(userId)
    .select("savedPlaylists followedArtists")
    .populate("savedPlaylists", "name description coverArt slug isSystem musics");
  if (!user) {
    return { status: 404, body: { message: "User not found" } };
  }
  return {
    status: 200,
    body: {
      savedPlaylists: user.savedPlaylists || [],
      followedArtists: user.followedArtists || [],
    },
  };
}

async function toggleSavePlaylist({ id, userId, saved }) {
  const target = await playlistModel.findById(id).select("_id");
  if (!target) {
    return { status: 404, body: { message: "Playlist not found" } };
  }

  let desiredSaved = typeof saved === "boolean" ? saved : null;
  if (desiredSaved === null) {
    const current = await userModel.findById(userId).select("savedPlaylists");
    if (!current) return { status: 404, body: { message: "User not found" } };
    desiredSaved = !(current.savedPlaylists || []).some((p) => String(p) === id);
  }

  const update = desiredSaved
    ? { $addToSet: { savedPlaylists: id } }
    : { $pull: { savedPlaylists: id } };

  const updated = await userModel.findByIdAndUpdate(userId, update, {
    returnDocument: "after",
    select: "savedPlaylists",
  });
  if (!updated) return { status: 404, body: { message: "User not found" } };

  return {
    status: 200,
    body: {
      message: desiredSaved ? "Playlist saved to library" : "Playlist removed from library",
      isSaved: desiredSaved,
      savedPlaylists: updated.savedPlaylists || [],
    },
  };
}

async function toggleFollowArtist({ artistName, userId, followed }) {
  let desiredFollowed = typeof followed === "boolean" ? followed : null;
  if (desiredFollowed === null) {
    const current = await userModel.findById(userId).select("followedArtists");
    if (!current) return { status: 404, body: { message: "User not found" } };
    desiredFollowed = !(current.followedArtists || []).includes(artistName);
  }

  const update = desiredFollowed
    ? { $addToSet: { followedArtists: artistName } }
    : { $pull: { followedArtists: artistName } };

  const updated = await userModel.findByIdAndUpdate(userId, update, {
    returnDocument: "after",
    select: "followedArtists",
  });
  if (!updated) return { status: 404, body: { message: "User not found" } };

  return {
    status: 200,
    body: {
      message: desiredFollowed ? `Following ${artistName}` : `Unfollowed ${artistName}`,
      isFollowed: desiredFollowed,
      followedArtists: updated.followedArtists || [],
    },
  };
}

module.exports = {
  toggleLikeMusic,
  getLikedMusics,
  getListeningHistory,
  getUserLibrary,
  toggleSavePlaylist,
  toggleFollowArtist,
};
