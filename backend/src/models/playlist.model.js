const mongoose = require("mongoose");

const playlistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Playlist name is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    coverArt: {
      type: String,
      default: "",
    },
    slug: {
      type: String,
      trim: true,
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ["user", "ruvibe", "manual", "listenbrainz", "musicbrainz", "lastfm", "ai"],
      default: "user",
    },
    sourceUrl: {
      type: String,
      default: "",
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    nextSyncAt: {
      type: Date,
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return !this.isSystem;
      },
    },
    musics: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "music",
      },
    ],
  },
  {
    timestamps: true,
  }
);

playlistSchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { isSystem: true, slug: { $type: "string" } } }
);

const playlistModel = mongoose.model("Playlist", playlistSchema);

module.exports = playlistModel;
