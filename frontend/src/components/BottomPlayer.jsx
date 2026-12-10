import { useEffect, useState, useRef } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  ListMusic,
  Volume2,
  Volume1,
  VolumeX,
  X,
  Music,
  Maximize2,
  Trash2,
  Moon,
  Gauge,
  Check,
  Heart,
  Disc,
} from "lucide-react";
import api from "../api/axios";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../store/usePlayerStore";
import { useFavoritesStore } from "../store/useFavoritesStore";
import { useToastStore } from "../store/useToastStore";

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function PlayerProgress({ track, onSeek }) {
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration) || track.duration || 0;
  if (track.isRadio) return <span className="text-xs text-gray-400">Live</span>;

  return (
    <div className="w-full flex items-center gap-2.5 text-[10px] font-mono text-gray-400">
      <span className="w-8 text-right">{formatTime(currentTime)}</span>
      <input
        type="range"
        aria-label="Playback position"
        min={0}
        max={duration || 1}
        step={0.1}
        value={Math.min(currentTime, duration)}
        disabled={!duration}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="min-w-0 flex-1 h-1 bg-white/15 rounded-lg appearance-none cursor-pointer accent-blue-500"
      />
      <span className="w-8">{formatTime(duration)}</span>
    </div>
  );
}

export default function BottomPlayer({ onSeek, onOpenFullScreen }) {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    playNext,
    playPrevious,
    isShuffle,
    isRepeat,
    toggleShuffle,
    toggleRepeat,
    volume,
    isMuted,
    setVolume,
    toggleMute,
    playbackRate,
    setPlaybackRate,
    sleepTimer,
    sleepTimerRemaining,
    setSleepTimer,
    cancelSleepTimer,
    queue,
    currentIndex,
    playTrack,
    removeFromQueueByIndex,
    clearUpcomingQueue,
    recentlyPlayed,
  } = usePlayerStore(useShallow((state) => ({
    currentTrack: state.currentTrack,
    isPlaying: state.isPlaying,
    togglePlay: state.togglePlay,
    playNext: state.playNext,
    playPrevious: state.playPrevious,
    isShuffle: state.isShuffle,
    isRepeat: state.isRepeat,
    toggleShuffle: state.toggleShuffle,
    toggleRepeat: state.toggleRepeat,
    volume: state.volume,
    isMuted: state.isMuted,
    setVolume: state.setVolume,
    toggleMute: state.toggleMute,
    playbackRate: state.playbackRate,
    setPlaybackRate: state.setPlaybackRate,
    sleepTimer: state.sleepTimer,
    sleepTimerRemaining: state.sleepTimerRemaining,
    setSleepTimer: state.setSleepTimer,
    cancelSleepTimer: state.cancelSleepTimer,
    queue: state.queue,
    currentIndex: state.currentIndex,
    playTrack: state.playTrack,
    removeFromQueueByIndex: state.removeFromQueueByIndex,
    clearUpcomingQueue: state.clearUpcomingQueue,
    recentlyPlayed: state.recentlyPlayed,
  })));

  const { toggleLike, isLiked } = useFavoritesStore();
  const { showToast } = useToastStore();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [lyrics, setLyrics] = useState("");
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  const sleepMenuRef = useRef(null);
  const speedMenuRef = useRef(null);

  const track =
    currentTrack || (recentlyPlayed && recentlyPlayed.length > 0 ? recentlyPlayed[0] : null);

  const artistName =
    typeof track?.artist === "object"
      ? track.artist?.username || track.artist?.name || "Artist"
      : track?.artist || track?.artistName || "Artist";

  useEffect(() => {
    function handleClickOutside(e) {
      if (sleepMenuRef.current && !sleepMenuRef.current.contains(e.target)) {
        setShowSleepMenu(false);
      }
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target)) {
        setShowSpeedMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!showLyrics || !track?.title) return;
    let isMounted = true;
    async function fetchLyrics() {
      setLoadingLyrics(true);
      try {
        const res = await api.get(
          `/music/lyrics?artist=${encodeURIComponent(artistName)}&title=${encodeURIComponent(track.title)}`
        );
        if (isMounted) {
          setLyrics(
            res.data?.lyrics ||
              `♪ Listening to "${track.title}" by ${artistName} ♪\n\n(Lyrics currently not indexed for this track.)`
          );
        }
      } catch {
        if (isMounted) {
          setLyrics(`♪ Now Playing: ${track.title} ♪\n\nFeel the RuVibe!`);
        }
      } finally {
        if (isMounted) setLoadingLyrics(false);
      }
    }
    fetchLyrics();
    return () => {
      isMounted = false;
    };
  }, [showLyrics, track?.title, artistName]);

  const upcomingTracks = showQueue ? queue.slice(currentIndex + 1) : [];
  const trackIsLiked = track?._id ? isLiked(track._id) : false;

  const VolumeIcon =
    isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const speedOptions = [0.75, 1, 1.25, 1.5, 2];
  const sleepOptions = [
    { label: "Off", value: null },
    { label: "15 mins", value: 15 },
    { label: "30 mins", value: 30 },
    { label: "End of Track", value: "end_of_track" },
  ];

  const handleSelectSleepTimer = (val, label) => {
    if (val === null) {
      cancelSleepTimer();
      showToast("Sleep timer turned off", "info");
    } else {
      setSleepTimer(val);
      showToast(`Sleep timer set for ${label}`);
    }
    setShowSleepMenu(false);
  };

  if (!track) {
    return (
      <footer className="h-14 sm:h-20 bg-[#12131d] border-t border-white/5 px-4 lg:px-8 flex items-center justify-between text-xs text-gray-500 shrink-0 select-none z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
            <Disc size={18} className="text-gray-400" />
          </div>
          <span>Select any song to start listening on RuVibe</span>
        </div>
        <span className="hidden sm:inline font-mono text-[10px] text-gray-600">
          Audio Engine Ready
        </span>
      </footer>
    );
  }

  return (
    <footer className="relative bg-[#12131d] border-t border-white/10 px-4 lg:px-8 py-2.5 shrink-0 select-none z-30">
      {/* Slide-up Queue Drawer */}
      {showQueue && (
        <div className="absolute bottom-full right-4 mb-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] h-[min(24rem,calc(100dvh-6rem))] bg-[#161824] border border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col z-40 animate-fadeIn">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/5">
            <div className="flex items-center gap-2">
              <ListMusic size={16} className="text-blue-500" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Up Next ({upcomingTracks.length})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {upcomingTracks.length > 0 && (
                <button
                  onClick={clearUpcomingQueue}
                  className="text-[10px] text-gray-400 hover:text-red-400 font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setShowQueue(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
            {upcomingTracks.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-12">
                No upcoming tracks in queue.
              </p>
            ) : (
              upcomingTracks.map((item, idx) => {
                const actualIndex = currentIndex + 1 + idx;
                const itemArtist =
                  typeof item.artist === "object"
                    ? item.artist?.username || item.artist?.name || "Artist"
                    : item.artist || "Artist";
                return (
                  <div
                    key={`${item._id}-${idx}`}
                    onClick={() => playTrack(item, queue)}
                    className="group flex items-center justify-between p-2 rounded-xl hover:bg-white/5 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.thumbnail || item.coverArt || "https://via.placeholder.com/80"}
                        alt={item.title}
                        className="w-9 h-9 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate">
                          {itemArtist}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromQueueByIndex(actualIndex);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-400 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Slide-up Lyrics Drawer */}
      {showLyrics && (
        <div className="absolute bottom-full right-4 mb-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] h-[min(24rem,calc(100dvh-6rem))] bg-[#161824] border border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col z-40 animate-fadeIn">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/5">
            <div className="flex items-center gap-2 min-w-0">
              <Music size={16} className="text-blue-500 shrink-0" />
              <h3 className="text-xs font-bold text-white truncate">
                {track.title}
              </h3>
            </div>
            <button
              onClick={() => setShowLyrics(false)}
              className="text-gray-400 hover:text-white p-1 rounded-lg cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
            {loadingLyrics ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
                <span className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Finding lyrics...</span>
              </div>
            ) : (
              <pre className="text-xs font-sans text-gray-300 leading-relaxed whitespace-pre-wrap select-text">
                {lyrics}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* Main Bottom Bar Grid */}
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* LEFT: Track Cover, Title, Artist & Like */}
        <div
          onClick={onOpenFullScreen}
          className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-none md:w-[24%] lg:w-[25%] cursor-pointer group"
        >
          <img
            src={track.thumbnail || track.coverArt || "https://via.placeholder.com/150"}
            alt={track.title}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-white/10 shadow-md bg-[#242738]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate group-hover:text-blue-400 transition-colors">
              {track.title}
            </p>
            <p className="text-[11px] text-gray-400 truncate mt-0.5">
              {artistName}
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleLike(track);
            }}
            className={`hidden sm:flex p-1.5 rounded-full transition-colors cursor-pointer shrink-0 ${
              trackIsLiked ? "text-red-500" : "text-gray-400 hover:text-white"
            }`}
            title={trackIsLiked ? "Remove from Liked" : "Like"}
          >
            <Heart size={15} fill={trackIsLiked ? "currentColor" : "none"} />
          </button>
        </div>

        {/* CENTER: Playback Controls + Scrubber (Desktop / Tablet) */}
        <div className="hidden md:flex flex-col items-center min-w-0 flex-1 max-w-xl gap-1.5">
          <div className="flex items-center gap-3 lg:gap-5">
            <button
              onClick={toggleShuffle}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isShuffle ? "text-blue-400" : "text-gray-400 hover:text-white"
              }`}
              title="Shuffle"
            >
              <Shuffle size={15} />
            </button>

            <button
              onClick={playPrevious}
              className="text-gray-300 hover:text-white transition-transform active:scale-90 cursor-pointer"
              title="Previous"
            >
              <SkipBack size={18} fill="currentColor" />
            </button>

            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-lg cursor-pointer"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause size={16} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <button
              onClick={playNext}
              className="text-gray-300 hover:text-white transition-transform active:scale-90 cursor-pointer"
              title="Next"
            >
              <SkipForward size={18} fill="currentColor" />
            </button>

            <button
              onClick={toggleRepeat}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isRepeat ? "text-blue-400" : "text-gray-400 hover:text-white"
              }`}
              title="Repeat"
            >
              <Repeat size={15} />
            </button>
          </div>

          <PlayerProgress track={track} onSeek={onSeek} />
        </div>

        {/* MOBILE CONTROLS (< md) */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md cursor-pointer"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" className="ml-0.5" />
            )}
          </button>
          <button
            onClick={playNext}
            className="p-3 text-gray-300 hover:text-white cursor-pointer"
            aria-label="Next track"
          >
            <SkipForward size={16} />
          </button>
        </div>

        {/* RIGHT: Lyrics, Queue, Speed, Sleep Timer, Volume, Fullscreen */}
        <div className="hidden md:flex items-center justify-end gap-1.5 lg:gap-2 shrink-0">
          <button
            onClick={() => {
              setShowLyrics((prev) => !prev);
              setShowQueue(false);
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              showLyrics ? "text-blue-400 bg-blue-500/15" : "text-gray-400 hover:text-white"
            }`}
            title="Lyrics"
          >
            <Music size={15} />
          </button>

          <button
            onClick={() => {
              setShowQueue((prev) => !prev);
              setShowLyrics(false);
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              showQueue ? "text-blue-400 bg-blue-500/15" : "text-gray-400 hover:text-white"
            }`}
            title="Up Next Queue"
          >
            <ListMusic size={16} />
          </button>

          {/* Speed */}
          <div className="relative hidden lg:block" ref={speedMenuRef}>
            <button
              onClick={() => {
                setShowSpeedMenu((prev) => !prev);
                setShowSleepMenu(false);
              }}
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/5 hover:bg-white/10 text-[10px] font-mono text-gray-300 cursor-pointer"
              title="Playback Speed"
            >
              <Gauge size={12} className="text-blue-400" />
              <span>{playbackRate}x</span>
            </button>
            {showSpeedMenu && (
              <div className="absolute bottom-8 right-0 w-24 bg-[#181a24] border border-white/15 rounded-2xl shadow-2xl p-1.5 z-50">
                {speedOptions.map((rate) => (
                  <button
                    key={rate}
                    onClick={() => {
                      setPlaybackRate(rate);
                      setShowSpeedMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs font-mono cursor-pointer ${
                      playbackRate === rate
                        ? "text-blue-400 bg-blue-500/10 font-bold"
                        : "text-gray-300 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span>{rate}x</span>
                    {playbackRate === rate && <Check size={11} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sleep Timer */}
          <div className="relative hidden lg:block" ref={sleepMenuRef}>
            <button
              onClick={() => {
                setShowSleepMenu((prev) => !prev);
                setShowSpeedMenu(false);
              }}
              className={`flex items-center gap-1 p-1.5 rounded-lg transition-colors cursor-pointer ${
                sleepTimer ? "text-amber-300 bg-amber-500/15" : "text-gray-400 hover:text-white"
              }`}
              title="Sleep Timer"
            >
              <Moon size={14} />
              {sleepTimerRemaining !== null && (
                <span className="text-[10px] font-mono">
                  {formatTime(sleepTimerRemaining)}
                </span>
              )}
            </button>
            {showSleepMenu && (
              <div className="absolute bottom-8 right-0 w-40 bg-[#181a24] border border-white/15 rounded-2xl shadow-2xl p-1.5 z-50">
                {sleepOptions.map((opt) => {
                  const isSelected =
                    (opt.value === null && !sleepTimer) || opt.value === sleepTimer;
                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleSelectSleepTimer(opt.value, opt.label)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer ${
                        isSelected
                          ? "text-amber-300 bg-amber-500/10 font-bold"
                          : "text-gray-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={11} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2 w-20 xl:w-24">
            <button
              onClick={toggleMute}
              className="text-gray-400 hover:text-white cursor-pointer"
              title="Mute (M)"
            >
              <VolumeIcon size={16} />
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={isMuted ? 0 : Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="w-full h-1 bg-white/15 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          <button
            onClick={onOpenFullScreen}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
            title="Full-Screen Mode (F)"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
    </footer>
  );
}
