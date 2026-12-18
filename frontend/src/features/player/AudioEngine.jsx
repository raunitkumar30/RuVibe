import { useEffect, useRef } from "react";
import { playbackApi } from "../../api/playback.api";
import { PLAYBACK_STATUS, REPEAT_MODE } from "../../constants/playbackStatus";
import { usePlayerStore } from "../../stores/player.store";
import { resolvePlayableTrack } from "./playbackResolver";
import { syncMediaSession } from "./mediaSession";

export function AudioEngine() {
  const audioRef = useRef(null);
  const retriedRef = useRef(new Set());

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const resolvedUri = usePlayerStore((s) => s.resolvedUri);
  const status = usePlayerStore((s) => s.status);
  const activeRequestId = usePlayerStore((s) => s.activeRequestId);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);

  const setResolvedSuccess = usePlayerStore((s) => s.setResolvedSuccess);
  const setStatus = usePlayerStore((s) => s.setStatus);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  // Resolve fresh playable URL whenever a new track load is requested
  useEffect(() => {
    if (!currentTrack || status !== PLAYBACK_STATUS.LOADING || activeRequestId === 0) {
      return;
    }

    const controller = new AbortController();
    const requestId = activeRequestId;

    resolvePlayableTrack(currentTrack, controller.signal)
      .then(({ uri, track }) => {
        if (controller.signal.aborted) return;
        const accepted = setResolvedSuccess(requestId, uri, track);
        if (accepted && !track.isLiveRadio && !track.isPodcast && track._id) {
          playbackApi.recordPlay(track._id).catch(() => {});
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "CanceledError") return;
        if (usePlayerStore.getState().activeRequestId !== requestId) return;
        setStatus(
          PLAYBACK_STATUS.ERROR,
          err?.response?.data?.message || err?.message || "Playback unavailable"
        );
        playNext("playback_failed");
      });

    return () => controller.abort();
  }, [activeRequestId, currentTrack, status, setResolvedSuccess, setStatus, playNext]);

  // Synchronize <audio> element src & play/pause state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (resolvedUri && audio.src !== resolvedUri) {
      audio.src = resolvedUri;
      audio.load?.();
    }

    if (status === PLAYBACK_STATUS.PLAYING && resolvedUri) {
      Promise.resolve(audio.play?.()).catch(() => {
        // Browser autoplay policy or interrupted load
      });
    } else if (status === PLAYBACK_STATUS.PAUSED || status === PLAYBACK_STATUS.IDLE) {
      audio.pause?.();
    }
  }, [resolvedUri, status]);

  // Synchronize volume, mute, and playback rate
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.playbackRate = playbackRate;
  }, [volume, isMuted, playbackRate]);

  // Media Session lock-screen controls
  useEffect(() => {
    syncMediaSession(currentTrack, {
      onPlay: () => {
        if (usePlayerStore.getState().status !== PLAYBACK_STATUS.PLAYING) {
          togglePlayPause();
        }
      },
      onPause: () => {
        if (usePlayerStore.getState().status === PLAYBACK_STATUS.PLAYING) {
          togglePlayPause();
        }
      },
      onPrev: () => playPrev(),
      onNext: () => playNext("user_skip"),
    });
  }, [currentTrack, togglePlayPause, playPrev, playNext]);

  // Sleep timer
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const ms = Math.max(0, sleepTimerEndsAt - Date.now());
    const timer = window.setTimeout(() => {
      if (usePlayerStore.getState().status === PLAYBACK_STATUS.PLAYING) {
        togglePlayPause();
      }
      setSleepTimer(null);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [sleepTimerEndsAt, togglePlayPause, setSleepTimer]);

  // Expose seek handler via custom window event for PlayerBar / ExpandedPlayer
  useEffect(() => {
    const handleSeek = (e) => {
      const audio = audioRef.current;
      const target = Number(e.detail);
      if (audio && Number.isFinite(target)) {
        audio.currentTime = Math.max(0, target);
        setProgress(audio.currentTime, audio.duration);
      }
    };
    window.addEventListener("ruvibe:seek", handleSeek);
    return () => window.removeEventListener("ruvibe:seek", handleSeek);
  }, [setProgress]);

  // Global keyboard shortcut: Space toggles play/pause outside form controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code !== "Space") return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || tag === "a") {
        return;
      }
      if (!usePlayerStore.getState().currentTrack) return;
      e.preventDefault();
      togglePlayPause();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlayPause]);

  const handleEnded = () => {
    if (repeatMode === REPEAT_MODE.ONE && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    playNext("auto");
  };

  const handleAudioError = () => {
    if (!currentTrack || !resolvedUri) return;
    const key = `${currentTrack._id}_${activeRequestId}`;
    if (!retriedRef.current.has(key) && !currentTrack.isLiveRadio && !currentTrack.isPodcast) {
      retriedRef.current.add(key);
      // Re-trigger fresh URL resolution once on expired stream URL
      usePlayerStore.setState((s) => ({
        status: PLAYBACK_STATUS.LOADING,
        resolvedUri: "",
        activeRequestId: s.activeRequestId + 1,
      }));
      return;
    }
    setStatus(PLAYBACK_STATUS.ERROR, "Stream failed to load");
    playNext("playback_failed");
  };

  return (
    <audio
      ref={audioRef}
      preload="metadata"
      onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime, e.currentTarget.duration)}
      onLoadedMetadata={(e) => setProgress(e.currentTarget.currentTime, e.currentTarget.duration)}
      onEnded={handleEnded}
      onError={handleAudioError}
      className="hidden"
    />
  );
}
