import { playbackApi } from "../../api/playback.api";
import { normalizeTrack } from "../../utils/normalizeTrack";

/**
 * Resolves a fresh playable audio URL for a track.
 * Live radio and direct podcast streams carry their own stream URL;
 * music catalog tracks resolve a fresh URL via GET /api/music/playback/:musicId.
 */
export async function resolvePlayableTrack(track, signal) {
  if (!track) {
    throw new Error("No track provided");
  }

  if (track.isLiveRadio || track.isPodcast) {
    if (!track.uri) {
      throw new Error("Stream URL unavailable");
    }
    return { uri: track.uri, track };
  }

  const resolved = await playbackApi.resolvePlayback(track._id, signal);
  const normalized = normalizeTrack(resolved);
  if (!normalized?.uri || !normalized.isPlayable) {
    throw new Error("Playback unavailable for this track");
  }

  return { uri: normalized.uri, track: normalized };
}
