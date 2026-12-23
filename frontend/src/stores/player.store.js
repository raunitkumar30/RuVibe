import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  MAX_CONSECUTIVE_SKIP_ERRORS,
  PLAYBACK_STATUS,
  REPEAT_MODE,
} from "../constants/playbackStatus";

function stripEphemeralTrackFields(track) {
  if (!track) return null;
  const { uri: _omitUri, ...stable } = track;
  return stable;
}

export const usePlayerStore = create(
  persist(
    (set, get) => ({
      status: PLAYBACK_STATUS.IDLE,
      currentTrack: null,
      resolvedUri: "",
      queue: [],
      currentIndex: -1,
      currentTime: 0,
      duration: 0,
      volume: 0.85,
      isMuted: false,
      playbackRate: 1,
      repeatMode: REPEAT_MODE.OFF,
      isShuffle: false,
      consecutiveErrors: 0,
      errorMessage: "",
      activeRequestId: 0,
      sleepTimerEndsAt: null,
      isQueueOpen: false,
      isExpandedOpen: false,

      playTrack: (track, queueList = null) => {
        if (!track || track.isPlayable === false) return;
        const nextRequestId = get().activeRequestId + 1;
        const nextQueue =
          Array.isArray(queueList) && queueList.length > 0
            ? queueList.filter((t) => t && t.isPlayable !== false)
            : get().queue.length > 0
            ? get().queue
            : [track];

        let idx = nextQueue.findIndex((t) => String(t._id) === String(track._id));
        const finalQueue = idx >= 0 ? nextQueue : [track, ...nextQueue];
        if (idx < 0) idx = 0;

        set({
          currentTrack: track,
          resolvedUri: "",
          queue: finalQueue,
          currentIndex: idx,
          currentTime: 0,
          duration: Number(track.duration) || 0,
          status: PLAYBACK_STATUS.LOADING,
          errorMessage: "",
          consecutiveErrors: 0,
          activeRequestId: nextRequestId,
        });
      },

      setResolvedSuccess: (requestId, uri, enrichedTrack = null) => {
        if (get().activeRequestId !== requestId) return false;
        set((state) => ({
          resolvedUri: uri,
          currentTrack: enrichedTrack ? { ...state.currentTrack, ...enrichedTrack } : state.currentTrack,
          status: PLAYBACK_STATUS.PLAYING,
          errorMessage: "",
          consecutiveErrors: 0,
        }));
        return true;
      },

      setStatus: (status, errorMessage = "") => set({ status, errorMessage }),

      togglePlayPause: () => {
        const { status, currentTrack, resolvedUri, activeRequestId } = get();
        if (!currentTrack) return;
        if (status === PLAYBACK_STATUS.PLAYING) {
          set({ status: PLAYBACK_STATUS.PAUSED });
        } else if (
          status === PLAYBACK_STATUS.IDLE ||
          status === PLAYBACK_STATUS.ERROR ||
          !resolvedUri
        ) {
          set({
            status: PLAYBACK_STATUS.LOADING,
            resolvedUri: "",
            errorMessage: "",
            consecutiveErrors: 0,
            activeRequestId: activeRequestId + 1,
          });
        } else if (status === PLAYBACK_STATUS.PAUSED) {
          set({ status: PLAYBACK_STATUS.PLAYING, errorMessage: "" });
        }
      },

      setProgress: (currentTime, duration) =>
        set((state) => ({
          currentTime: Number.isFinite(currentTime) ? currentTime : state.currentTime,
          duration: Number.isFinite(duration) && duration > 0 ? duration : state.duration,
        })),

      playNext: (reason = "auto") => {
        const { queue, currentIndex, isShuffle, repeatMode, consecutiveErrors } = get();
        if (queue.length === 0) return null;

        if (reason === "playback_failed" && consecutiveErrors + 1 >= MAX_CONSECUTIVE_SKIP_ERRORS) {
          set({
            status: PLAYBACK_STATUS.ERROR,
            errorMessage: "Multiple tracks failed to play. Playback paused.",
            consecutiveErrors: consecutiveErrors + 1,
          });
          return null;
        }

        let nextIdx = currentIndex + 1;
        if (isShuffle && queue.length > 1) {
          const candidates = queue
            .map((_, i) => i)
            .filter((i) => i !== currentIndex);
          nextIdx = candidates[Math.floor(Math.random() * candidates.length)];
        } else if (nextIdx >= queue.length) {
          if (repeatMode === REPEAT_MODE.ALL) {
            nextIdx = 0;
          } else if (reason === "playback_failed") {
            set({
              status: PLAYBACK_STATUS.ERROR,
              errorMessage: "Unable to play track. Retry or choose another song.",
              consecutiveErrors: consecutiveErrors + 1,
            });
            return null;
          } else {
            set({ status: PLAYBACK_STATUS.PAUSED, currentTime: 0 });
            return null;
          }
        }

        const nextTrack = queue[nextIdx];
        if (!nextTrack) return null;
        const nextRequestId = get().activeRequestId + 1;
        set({
          currentTrack: nextTrack,
          resolvedUri: "",
          currentIndex: nextIdx,
          currentTime: 0,
          duration: Number(nextTrack.duration) || 0,
          status: PLAYBACK_STATUS.LOADING,
          errorMessage: "",
          consecutiveErrors:
            reason === "playback_failed" ? consecutiveErrors + 1 : 0,
          activeRequestId: nextRequestId,
        });
        return nextTrack;
      },

      playPrev: () => {
        const { queue, currentIndex, currentTime } = get();
        if (queue.length === 0) return null;
        if (currentTime > 3) {
          set({ currentTime: 0 });
          return get().currentTrack;
        }
        const prevIdx = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
        const prevTrack = queue[prevIdx];
        if (!prevTrack) return null;
        const nextRequestId = get().activeRequestId + 1;
        set({
          currentTrack: prevTrack,
          resolvedUri: "",
          currentIndex: prevIdx,
          currentTime: 0,
          duration: Number(prevTrack.duration) || 0,
          status: PLAYBACK_STATUS.LOADING,
          errorMessage: "",
          consecutiveErrors: 0,
          activeRequestId: nextRequestId,
        });
        return prevTrack;
      },

      addToQueue: (track) => {
        if (!track || track.isPlayable === false) return;
        set((state) => {
          const exists = state.queue.some((t) => String(t._id) === String(track._id));
          if (exists) return state;
          return { queue: [...state.queue, track] };
        });
      },

      removeFromQueue: (index) =>
        set((state) => {
          if (index < 0 || index >= state.queue.length) return state;
          const nextQueue = state.queue.filter((_, i) => i !== index);
          let nextIndex = state.currentIndex;
          if (index < state.currentIndex) nextIndex -= 1;
          else if (index === state.currentIndex) {
            nextIndex = Math.min(nextIndex, nextQueue.length - 1);
          }
          return { queue: nextQueue, currentIndex: nextIndex };
        }),

      reorderQueue: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.queue.length ||
            toIndex >= state.queue.length ||
            fromIndex === toIndex
          ) {
            return state;
          }
          const nextQueue = [...state.queue];
          const [moved] = nextQueue.splice(fromIndex, 1);
          nextQueue.splice(toIndex, 0, moved);
          const currentId = state.currentTrack?._id;
          const nextIndex = currentId
            ? nextQueue.findIndex((t) => String(t._id) === String(currentId))
            : state.currentIndex;
          return { queue: nextQueue, currentIndex: nextIndex };
        }),

      clearQueue: () =>
        set((state) => ({
          queue: state.currentTrack ? [state.currentTrack] : [],
          currentIndex: state.currentTrack ? 0 : -1,
        })),

      toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

      cycleRepeat: () =>
        set((state) => {
          const order = [REPEAT_MODE.OFF, REPEAT_MODE.ALL, REPEAT_MODE.ONE];
          const next = order[(order.indexOf(state.repeatMode) + 1) % order.length];
          return { repeatMode: next };
        }),

      setVolume: (volume) =>
        set({
          volume: Math.min(1, Math.max(0, Number(volume) || 0)),
          isMuted: Number(volume) <= 0,
        }),

      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

      setPlaybackRate: (rate) => set({ playbackRate: Number(rate) || 1 }),

      setSleepTimer: (minutes) =>
        set({
          sleepTimerEndsAt:
            minutes && minutes > 0 ? Date.now() + minutes * 60 * 1000 : null,
        }),

      setQueueOpen: (open) => set({ isQueueOpen: Boolean(open) }),
      setExpandedOpen: (open) => set({ isExpandedOpen: Boolean(open) }),
    }),
    {
      name: "ruvibe-player-state",
      partialize: (state) => ({
        currentTrack: stripEphemeralTrackFields(state.currentTrack),
        queue: (state.queue || []).map(stripEphemeralTrackFields),
        currentIndex: state.currentIndex,
        currentTime: state.currentTime,
        volume: state.volume,
        isMuted: state.isMuted,
        playbackRate: state.playbackRate,
        repeatMode: state.repeatMode,
        isShuffle: state.isShuffle,
      }),
    }
  )
);
