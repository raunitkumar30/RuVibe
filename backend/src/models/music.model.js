const mongoose = require("mongoose");

const musicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Song title is required"],
      trim: true,
    },
    uri: {
      type: String,
      required: function () {
        return this.isUploaded;
      },
      default: "",
    },
    source: {
      type: String,
      enum: ["upload", "jiosaavn", "itunes", "manual", "legacy"],
      default: "legacy",
    },
    providerTrackId: {
      type: String,
    },
    manualKey: {
      type: String,
      trim: true,
    },
    metadataSource: {
      type: String,
      enum: ["upload", "jiosaavn", "listenbrainz", "musicbrainz", "ruvibe", "lastfm", "legacy"],
      default: "legacy",
    },
    playbackType: {
      type: String,
      enum: ["full", "preview", "unavailable"],
      default: "unavailable",
    },
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    artistId: {
      type: String,
      trim: true,
    },
    artistName: {
      type: String,
      trim: true,
      default: "Artist",
    },
    album: {
      type: String,
      trim: true,
      default: "Single",
    },
    albumId: {
      type: String,
      trim: true,
    },
    isUploaded: {
      type: Boolean,
      default: false,
    },
    coverArt: {
      type: String,
      default:
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
    },
    genre: {
      type: String,
      trim: true,
      default: "Unknown",
    },
    genres: {
      type: [String],
      default: [],
    },
    language: {
      type: String,
      trim: true,
      default: "Unknown",
    },
    moods: {
      type: [String],
      default: [],
    },
    energy: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5,
    },
    duration: {
      type: Number,
      default: 0,
    },
    playCount: {
      type: Number,
      default: 0,
    },
    likesCount: {
      type: Number,
      default: 0,
    },
    skipCount: {
      type: Number,
      default: 0,
    },
    dailyStats: {
      type: [
        {
          date: { type: String, required: true }, // YYYY-MM-DD (UTC)
          plays: { type: Number, default: 0 },
          likes: { type: Number, default: 0 },
          skips: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    releaseDate: {
      type: Date,
      default: Date.now,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true }
);

musicSchema.index(
  { title: "text", genre: "text" },
  {
    default_language: "none",
    language_override: "searchLanguage",
  }
);
musicSchema.index(
  { source: 1, providerTrackId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      source: "jiosaavn",
      providerTrackId: { $type: "string" },
    },
  }
);
musicSchema.index(
  { manualKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      manualKey: { $type: "string" },
    },
  }
);

module.exports = mongoose.model("music", musicSchema);