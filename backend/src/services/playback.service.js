const itunes = require("../providers/itunes.provider");
const { trackIdentity, storedIdentity } = require("../utils/trackIdentity");
const musicModel = require("../models/music.model");
const userModel = require("../models/user.model");
const musicApiService = require("./musicApi.service");
const { isObjectId } = require("../utils/sanitization");

async function recordDailyEngagement(musicId, field, delta = 1) {
  if (!isObjectId(musicId)) return;
  const dateKey = new Date().toISOString().slice(0, 10);
  try {
    const updated = await musicModel.updateOne(
      { _id: musicId, "dailyStats.date": dateKey },
      { $inc: { [`dailyStats.$.${field}`]: delta } }
    );
    if (!updated?.modifiedCount && delta > 0) {
      await musicModel.updateOne(
        { _id: musicId },
        {
          $push: {
            dailyStats: {
              $each: [
                {
                  date: dateKey,
                  plays: field === "plays" ? delta : 0,
                  likes: field === "likes" ? delta : 0,
                  skips: field === "skips" ? delta : 0,
                },
              ],
              $slice: -30,
            },
          },
        }
      );
    }
  } catch {
    // Non-fatal engagement metric update
  }
}

async function lookup({ source, providerTrackId }) {
  if (!providerTrackId) return null;
  return source === "itunes"
    ? itunes.lookupPreview(providerTrackId)
    : musicApiService.getTrackById(providerTrackId);
}

async function resolvePlayback(id) {
  if (isObjectId(id)) {
    const doc = await musicModel.findById(id);
    if (!doc) {
      return { status: 404, body: { message: "Track not found", isPlayable: false } };
    }
    const obj = doc.toObject ? doc.toObject() : doc;

    if (obj.isUploaded && obj.uri) {
      return {
        status: 200,
        body: {
          track: {
            ...obj,
            source: "upload",
            metadataSource: "upload",
            artist: obj.artistName || obj.artist,
            artistId: obj.artist?._id ? String(obj.artist._id) : obj.artist ? String(obj.artist) : undefined,
            playbackType: "full",
            isPlayable: true,
          },
        },
      };
    }

    if (["jiosaavn", "itunes"].includes(obj.source) && obj.providerTrackId) {
      const fresh = await lookup(storedIdentity(obj));
      if (!fresh?.uri) {
        return {
          status: 404,
          body: {
            message: "Playback unavailable for this track",
            playbackType: "unavailable",
            isPlayable: false,
          },
        };
      }
      return {
        status: 200,
        body: {
          track: {
            ...fresh,
            _id: String(obj._id),
            metadataSource: obj.metadataSource || "jiosaavn",
            artistId: fresh.artistId || obj.artistId,
            albumId: fresh.albumId || obj.albumId,
            playbackType: fresh.isPreview ? "preview" : "full",
            isPlayable: true,
          },
        },
      };
    }

    return {
      status: 404,
      body: {
        message: "Playback unavailable for legacy track",
        playbackType: "unavailable",
        isPlayable: false,
      },
    };
  }

  const identity = trackIdentity({ musicId: id });
  if (!identity.providerTrackId) {
    return { status: 400, body: { message: "Missing provider ID", isPlayable: false } };
  }
  const track = await lookup(identity);
  if (!track?.uri) {
    return {
      status: 404,
      body: {
        message: "Playback unavailable for this track",
        playbackType: "unavailable",
        isPlayable: false,
      },
    };
  }

  return {
    status: 200,
    body: {
      track: {
        ...track,
        isPlayable: true,
        playbackType: track.isPreview ? "preview" : "full",
      },
    },
  };
}

async function recordPlay({ musicId, userId, rawBody = {} }) {
  if (isObjectId(musicId)) {
    await musicModel.updateOne({ _id: musicId }, { $inc: { playCount: 1 } });
    await recordDailyEngagement(musicId, "plays", 1);
  }

  const user = await userModel.findById(userId).select("listeningHistory");
  if (!user) {
    return { status: 404, body: { message: "User not found" } };
  }

  const history = Array.isArray(user.listeningHistory) ? user.listeningHistory : [];
  const existing = history.find((item) => String(item?._id || item) === musicId);

  const entry = {
    _id: musicId,
    title: String(rawBody.title || existing?.title || "Unknown Title").slice(0, 200),
    artist:
      typeof rawBody.artist === "object"
        ? String(rawBody.artist?.username || rawBody.artist?.name || existing?.artist || "Artist").slice(0, 100)
        : String(rawBody.artist || existing?.artist || "Artist").slice(0, 100),
    coverArt: String(rawBody.coverArt || existing?.coverArt || "").slice(0, 500),
    uri: String(rawBody.uri || existing?.uri || "").slice(0, 500),
    duration: Number(rawBody.duration ?? existing?.duration ?? 0),
    genre: String(rawBody.genre || existing?.genre || "Music").slice(0, 50),
    playCount: (Number(existing?.playCount) || 0) + 1,
    lastPlayedAt: new Date().toISOString(),
  };

  const nextHistory = [
    entry,
    ...history.filter((item) => String(item?._id || item) !== musicId),
  ].slice(0, 50);

  await userModel.updateOne(
    { _id: userId },
    { $set: { listeningHistory: nextHistory } }
  );

  return {
    status: 200,
    body: {
      message: "Play recorded",
      entry,
      historyCount: nextHistory.length,
    },
  };
}

async function recordSkip({ musicId, reason = "user_skip" }) {
  const cleanReason = String(reason || "user_skip").trim().toLowerCase();
  if (cleanReason !== "user_skip") {
    return {
      status: 200,
      body: {
        message: "Non-intentional skip ignored",
        recorded: false,
        reason: cleanReason,
        musicId,
      },
    };
  }

  if (isObjectId(musicId)) {
    await musicModel.updateOne({ _id: musicId }, { $inc: { skipCount: 1 } });
    await recordDailyEngagement(musicId, "skips", 1);
  }

  return {
    status: 200,
    body: { message: "Intentional skip recorded", recorded: true, musicId },
  };
}

module.exports = {
  recordDailyEngagement,
  resolvePlayback,
  recordPlay,
  recordSkip,
};
