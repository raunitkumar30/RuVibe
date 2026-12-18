const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      minlength: [3, "Username must be at least 3 characters"],
      maxlength: [30, "Username cannot exceed 30 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId; // Only required for email/password accounts
      },
      minlength: [6, "Password must be at least 6 characters"],
    },
    googleId: {
      type: String,
      default: null,
    },
    avatar: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["user", "artist"],
      default: "user",
    },
    likedSongs: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    savedPlaylists: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Playlist" }],
      default: [],
    },
    followedArtists: {
      type: [String],
      default: [],
    },
    listeningHistory: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    preferences: {
      genres: { type: [String], default: [] },
      languages: { type: [String], default: [] },
      artists: { type: [String], default: [] },
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const userModel = mongoose.model("User", userSchema);

module.exports = userModel;