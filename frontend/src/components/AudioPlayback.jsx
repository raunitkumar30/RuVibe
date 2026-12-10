import { useEffect } from "react";
import { usePlayerStore } from "../store/usePlayerStore";
import { useToastStore } from "../store/useToastStore";

function finishSleepTimer(message) {
  usePlayerStore.setState({
    isPlaying: false,
    sleepTimer: null,
    sleepTimerRemaining: null,
  });
  useToastStore.getState().showToast(message, "info");
}

export default function AudioPlayback({ audioRef }) {
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const sleepTimer = usePlayerStore((state) => state.sleepTimer);

  useEffect(() => {
    const audio = audioRef.current;
    let playAttempt = 0;

    function syncAudio(state, previous) {
      if (state.volume !== previous?.volume) audio.volume = state.volume;
      if (state.isMuted !== previous?.isMuted) audio.muted = state.isMuted;
      const uri = state.currentTrack?.uri || "";
      const sourceChanged = uri !== (audio.getAttribute("src") || "");
      if (sourceChanged) {
        if (uri) {
          audio.src = uri;
        } else {
          audio.removeAttribute("src");
          audio.load();
        }
      } else if (uri && state.restartCount !== previous?.restartCount) {
        audio.currentTime = 0;
      }
      if (sourceChanged || state.playbackRate !== previous?.playbackRate) {
        audio.playbackRate = state.playbackRate;
      }

      if (!sourceChanged && state.restartCount === previous?.restartCount &&
          state.isPlaying === previous?.isPlaying) return;

      const attempt = ++playAttempt;
      if (uri && state.isPlaying) {
        audio.play().catch(() => {
          if (attempt === playAttempt) {
            usePlayerStore.setState({ isPlaying: false });
          }
        });
      } else {
        audio.pause();
      }
    }

    syncAudio(usePlayerStore.getState());
    // Run play() in the same user interaction that updates the store.
    const unsubscribe = usePlayerStore.subscribe(syncAudio);
    return () => {
      ++playAttempt;
      unsubscribe();
      audio.pause();
    };
  }, [audioRef]);

  useEffect(() => {
    if (!isPlaying || typeof sleepTimer !== "number") return;
    const timer = setInterval(() => {
      usePlayerStore.getState().tickSleepTimer();
      if (usePlayerStore.getState().sleepTimerRemaining === 0) {
        finishSleepTimer("Sleep timer ended. Music paused.");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, sleepTimer]);

  return (
    <audio
      ref={audioRef}
      preload="none"
      onTimeUpdate={(event) => {
        usePlayerStore.getState().setCurrentTime(event.currentTarget.currentTime);
      }}
      onDurationChange={(event) => {
        usePlayerStore.getState().setDuration(event.currentTarget.duration);
      }}
      onEnded={() => {
        const state = usePlayerStore.getState();
        if (state.sleepTimer === "end_of_track") {
          finishSleepTimer("Track finished. Sleep timer completed.");
        } else {
          state.playNext();
        }
      }}
    />
  );
}
