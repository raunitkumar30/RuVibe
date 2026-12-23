import { playbackApi } from "../api/playback.api";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";
import { usePlayerStore } from "../stores/player.store";

export function usePlayTrack() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playNext = usePlayerStore((s) => s.playNext);

  const handlePlayTrack = (track, queueList = null) => {
    if (!track || track.isPlayable === false) return;
    if (currentTrack && String(currentTrack._id) === String(track._id)) {
      if (status === PLAYBACK_STATUS.LOADING) {
        return;
      }
      if (status === PLAYBACK_STATUS.PLAYING || status === PLAYBACK_STATUS.PAUSED) {
        togglePlayPause();
        return;
      }
    }
    playTrack(track, queueList);
  };

  const handleUserSkip = () => {
    if (currentTrack && !currentTrack.isLiveRadio && !currentTrack.isPodcast) {
      playbackApi.recordSkip(currentTrack._id, "user_skip").catch(() => {});
    }
    playNext("user_skip");
  };

  return {
    currentTrack,
    isPlaying: status === PLAYBACK_STATUS.PLAYING,
    isLoading: status === PLAYBACK_STATUS.LOADING,
    handlePlayTrack,
    handleUserSkip,
  };
}
