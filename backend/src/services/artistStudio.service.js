const musicModel = require("../models/music.model");
const albumModel = require("../models/album.model");
const musicApiService = require("./musicApi.service");
const { uploadFile } = require("./storage.service");

async function createMusic({ userId, title, album, genre, audioFile, coverFile }) {
  const [uploadResult, coverUploadResult, metadata] = await Promise.all([
    uploadFile(audioFile),
    coverFile ? uploadFile(coverFile) : Promise.resolve(null),
    musicApiService.getTrackMetadata(title),
  ]);

  const cleanTitle = String(title || "Untitled Track").trim().slice(0, 150);
  const cleanGenre = genre ? String(genre).trim().slice(0, 60) : metadata?.genre;

  const music = await musicModel.create({
    title: cleanTitle,
    artist: userId,
    artistName: metadata?.artistName || undefined,
    isUploaded: true,
    album: album || metadata?.albumTitle,
    coverArt: coverUploadResult?.url || metadata?.coverArt,
    duration: metadata?.duration,
    genre: cleanGenre,
    uri: uploadResult.url,
  });

  if (album) {
    await albumModel.findByIdAndUpdate(album, {
      $push: { musics: music._id },
    });
  }

  return music;
}

async function createAlbum({ userId, title, musics }) {
  const cleanTitle = String(title).trim().slice(0, 150);
  const cleanMusics = Array.isArray(musics)
    ? musics.map((id) => String(id)).slice(0, 50)
    : [];

  return albumModel.create({
    title: cleanTitle,
    artist: userId,
    musics: cleanMusics,
  });
}

async function getMyUploads(userId) {
  const musics = await musicModel
    .find({ artist: userId, isUploaded: true })
    .populate("artist", "username email role")
    .sort({ createdAt: -1 });

  return musics.map((track, i) => {
    const obj = track.toObject ? track.toObject() : track;
    return {
      ...obj,
      artist: obj.artistName || obj.artist,
      rank: String(i + 1).padStart(2, "0"),
      plays: obj.plays || "Uploaded Track",
    };
  });
}

async function updateMyMusic({ musicId, userId, title, genre }) {
  const music = await musicModel.findById(musicId);
  if (!music) {
    return { status: 404, body: { message: "Track not found" } };
  }

  if (!music.artist || music.artist.toString() !== userId) {
    return { status: 403, body: { message: "You can only edit your own uploaded tracks" } };
  }

  if (title !== undefined) {
    const cleanTitle = String(title).trim().slice(0, 150);
    if (!cleanTitle) {
      return { status: 400, body: { message: "Track title cannot be empty" } };
    }
    music.title = cleanTitle;
  }

  if (genre !== undefined) {
    music.genre = String(genre).trim().slice(0, 60);
  }

  await music.save();
  await music.populate("artist", "username email role");

  return {
    status: 200,
    body: {
      message: "Track updated successfully",
      music,
    },
  };
}

async function deleteMyMusic({ musicId, userId }) {
  const music = await musicModel.findById(musicId);
  if (!music) {
    return { status: 404, body: { message: "Track not found" } };
  }

  if (!music.artist || music.artist.toString() !== userId) {
    return { status: 403, body: { message: "You can only delete your own uploaded tracks" } };
  }

  await musicModel.findByIdAndDelete(music._id);
  await albumModel.updateMany({ musics: music._id }, { $pull: { musics: music._id } });

  return {
    status: 200,
    body: {
      message: "Track deleted successfully",
      musicId: music._id,
    },
  };
}

async function getArtistAnalytics(userId) {
  const uploads = await musicModel
    .find({ artist: userId, isUploaded: true })
    .sort({ playCount: -1, createdAt: -1 });

  let totalPlays = 0;
  let totalLikes = 0;
  const tracks = uploads.map((t) => {
    const plays = Number(t.playCount) || 0;
    const likesCount = Number(
      t.likesCount ?? (Array.isArray(t.likes) ? t.likes.length : 0)
    );
    totalPlays += plays;
    totalLikes += likesCount;
    return {
      _id: t._id,
      title: t.title,
      coverArt: t.coverArt,
      genre: t.genre,
      playCount: plays,
      likesCount,
      createdAt: t.createdAt,
    };
  });

  return {
    totalTracks: tracks.length,
    totalPlays,
    totalLikes,
    topTrack: tracks[0] || null,
    tracks,
  };
}

module.exports = {
  createMusic,
  createAlbum,
  getMyUploads,
  updateMyMusic,
  deleteMyMusic,
  getArtistAnalytics,
};
