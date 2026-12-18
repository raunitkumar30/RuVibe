export function syncMediaSession(track, handlers = {}) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return;
  }

  try {
    if (track && typeof window.MediaMetadata === "function") {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.title || "RuVibe",
        artist: track.artist || "Artist",
        album: track.album || "RuVibe",
        artwork: track.coverArt
          ? [{ src: track.coverArt, sizes: "512x512", type: "image/jpeg" }]
          : [],
      });
    }

    const actions = [
      ["play", handlers.onPlay],
      ["pause", handlers.onPause],
      ["previoustrack", handlers.onPrev],
      ["nexttrack", handlers.onNext],
    ];

    for (const [action, fn] of actions) {
      if (typeof fn === "function") {
        navigator.mediaSession.setActionHandler(action, fn);
      }
    }
  } catch {
    // Ignore unsupported Media Session properties in restricted browsers
  }
}
