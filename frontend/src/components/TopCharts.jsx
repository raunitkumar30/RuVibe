import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  Heart,
  MoreHorizontal,
  ListPlus,
  FastForward,
  FolderPlus,
  Loader2,
  Plus,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../store/usePlayerStore";
import { useFavoritesStore } from "../store/useFavoritesStore";
import { useToastStore } from "../store/useToastStore";

export default function TopCharts({
  tracks,
  activeFilter,
  catalogStatus,
  onAddToPlaylist,
  onLoadMoreSongs,
  loadingMoreSongs = false,
  hasMoreSongs = true,
  languageTabs = [],
  selectedLanguage = "All",
  onSelectLanguage,
}) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    addToQueue,
    playNextInQueue,
  } = usePlayerStore(useShallow((state) => ({ currentTrack: state.currentTrack, isPlaying: state.isPlaying, playTrack: state.playTrack, togglePlay: state.togglePlay, addToQueue: state.addToQueue, playNextInQueue: state.playNextInQueue })));

  const { toggleLike, isLiked } = useFavoritesStore();
  const { showToast } = useToastStore();

  const [activeMenuTrackId, setActiveMenuTrackId] = useState(null);
  const menuRef = useRef(null);

  const chartTracks = tracks && tracks.length > 0 ? tracks : [];

  // Close floating menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setActiveMenuTrackId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleRowClick = (track) => {
    if (currentTrack?._id === track._id) {
      togglePlay();
    } else {
      playTrack(track, chartTracks);
    }
  };

  const handlePlayNext = (e, track) => {
    e.stopPropagation();
    playNextInQueue(track);
    setActiveMenuTrackId(null);
    showToast(`Will play next: ${track.title}`);
  };

  const handleAddToQueue = (e, track) => {
    e.stopPropagation();
    addToQueue(track);
    setActiveMenuTrackId(null);
    showToast(`Added to queue: ${track.title}`);
  };

  return (
    <div className="select-none">
      {/* Header + Browse by Language Chips */}
      <div className="flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-3 mb-4">
        <div className="flex min-w-0 flex-col @2xl:flex-row @2xl:items-center gap-3 @2xl:gap-5">
          <div>
            <h2 className="text-base font-bold text-white tracking-wide">
              {activeFilter ? `Tracks by "${activeFilter}"` : "Top Charts"}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {activeFilter
                ? "All matching tracks available to stream in full"
                : "The most played songs right now"}
            </p>
          </div>

          {languageTabs.length > 0 && onSelectLanguage && (
            <div className="flex flex-wrap items-center gap-2">
              {languageTabs.map((lang) => {
                const isActive = selectedLanguage === lang;
                return (
                  <button
                    key={lang}
                    onClick={() => onSelectLanguage(lang)}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                      isActive
                        ? "bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-600/25"
                        : "bg-[#181a24] text-gray-300 hover:text-white border-white/10 hover:border-white/25"
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <span className="text-xs text-gray-400 font-medium font-mono shrink-0">
          {chartTracks.length} tracks loaded
        </span>
      </div>

      {/* Track List Table */}
      <div className="divide-y divide-white/5 relative">
        {catalogStatus === "loading" ? (
          // Shimmering Skeleton Rows during initial load
          <div className="divide-y divide-white/5">
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 px-3 animate-pulse"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-5 h-4 bg-white/10 rounded" />
                  <div className="w-11 h-11 bg-white/10 rounded-xl shrink-0" />
                  <div className="space-y-1.5 flex-1 max-w-xs">
                    <div className="h-3.5 bg-white/10 rounded w-4/5" />
                    <div className="h-2.5 bg-white/5 rounded w-1/2" />
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="w-20 h-3 bg-white/10 rounded hidden sm:block" />
                  <div className="w-10 h-3 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : chartTracks.length === 0 ? (
          <p role="status" className="px-3 py-6 text-sm text-gray-400">
            {catalogStatus === "error" ? "Could not load tracks. Try again in a moment." : "No tracks found."}
          </p>
        ) : (
          chartTracks.map((track, index) => {
            const isThisTrackCurrent = currentTrack?._id === track._id;
            const isThisTrackPlaying = isThisTrackCurrent && isPlaying;
            const isMenuOpen = activeMenuTrackId === track._id;

            const artistName =
              typeof track.artist === "object"
                ? track.artist?.username || "Artist"
                : track.artist || "Artist";

            const trackIsLiked = isLiked ? isLiked(track._id) : false;

            return (
              <div
                key={track._id || index}
                onClick={() => handleRowClick(track)}
                className={`group flex items-center justify-between py-2 px-1 sm:px-3 rounded-xl cursor-pointer transition-colors duration-150 relative ${
                  isThisTrackCurrent
                    ? "bg-blue-600/15"
                    : "hover:bg-white/5"
                }`}
              >
                {/* Left Column: Rank / Play & Artwork & Title */}
                <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1 pr-2 sm:pr-4">
                  <div className="w-6 text-center shrink-0">
                    {isThisTrackPlaying ? (
                      <div className="flex items-end justify-center gap-[2px] h-3.5">
                        <span className="w-1 bg-blue-500 rounded-full animate-eq-1"></span>
                        <span className="w-1 bg-blue-500 rounded-full animate-eq-2"></span>
                        <span className="w-1 bg-blue-500 rounded-full animate-eq-3"></span>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-mono font-bold ${
                          isThisTrackCurrent ? "text-blue-400" : "text-gray-500"
                        }`}
                      >
                        {track.rank || String(index + 1).padStart(2, "0")}
                      </span>
                    )}
                  </div>

                  <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#242738] shrink-0 border border-white/10 shadow-sm">
                    <img
                      loading="lazy"
                      decoding="async"
                      src={track.thumbnail || track.coverArt || "https://via.placeholder.com/150"}
                      alt={track.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.src =
                          "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80";
                      }}
                    />
                    <div
                      className={`absolute inset-0 bg-black/40 transition-opacity flex items-center justify-center text-white ${
                        isThisTrackPlaying
                          ? "opacity-100 bg-blue-600/60"
                          : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {isThisTrackPlaying ? (
                        <Pause size={16} fill="currentColor" />
                      ) : (
                        <Play size={16} fill="currentColor" className="ml-0.5" />
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold truncate transition-colors ${
                        isThisTrackCurrent
                          ? "text-blue-400"
                          : "text-white group-hover:text-blue-400"
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {artistName}
                    </p>
                  </div>
                </div>

                {/* Center Column: Plays Count */}
                <div className="hidden @3xl:block w-36 text-right pr-6">
                  <span className="text-xs text-gray-400 font-mono font-medium">
                    {track.plays || "Trending"}
                  </span>
                </div>

                {/* Center Column: Duration */}
                <div className="hidden @lg:block w-16 text-right pr-4">
                  <span className="text-xs text-gray-400 font-mono">
                    {track.duration
                      ? `${Math.floor(track.duration / 60)}:${String(
                          Math.floor(track.duration % 60)
                        ).padStart(2, "0")}`
                      : "3:30"}
                  </span>
                </div>

                {/* Right Column: Like Button & Floating 3-Dots Menu */}
                <div className="flex items-center gap-2 relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLike(track);
                    }}
                    className={`p-1.5 rounded-full transition-transform active:scale-75 cursor-pointer ${
                      trackIsLiked
                        ? "text-red-500 fill-red-500"
                        : "text-gray-500 hover:text-white"
                    }`}
                    title={trackIsLiked ? "Remove from Liked" : "Save to Liked"}
                  >
                    <Heart size={16} fill={trackIsLiked ? "currentColor" : "none"} />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuTrackId(isMenuOpen ? null : track._id);
                    }}
                    className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                    title="More options"
                  >
                    <MoreHorizontal size={16} />
                  </button>

                  {/* Floating Action Menu */}
                  {isMenuOpen && (
                    <div
                      ref={menuRef}
                      className="absolute right-0 top-10 w-44 bg-[#1b1d2a] border border-white/10 rounded-2xl shadow-2xl p-1.5 z-50 animate-fadeIn space-y-1"
                    >
                      <button
                        onClick={(e) => handlePlayNext(e, track)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
                      >
                        <FastForward size={14} className="text-blue-400" />
                        <span>Play Next</span>
                      </button>

                      <button
                        onClick={(e) => handleAddToQueue(e, track)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
                      >
                        <ListPlus size={14} className="text-purple-400" />
                        <span>Add to Queue</span>
                      </button>

                      {onAddToPlaylist && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToPlaylist(track);
                            setActiveMenuTrackId(null);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
                        >
                          <FolderPlus size={14} className="text-emerald-400" />
                          <span>Add to Playlist</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dynamic Load More Songs Button */}
      {onLoadMoreSongs && !activeFilter && hasMoreSongs && chartTracks.length > 0 && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={onLoadMoreSongs}
            disabled={loadingMoreSongs}
            className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-white/5 hover:bg-blue-600/20 text-xs font-bold text-gray-300 hover:text-blue-400 border border-white/5 hover:border-blue-500/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {loadingMoreSongs ? (
              <>
                <Loader2 size={14} className="animate-spin text-blue-400" />
                <span>Loading more chart tracks...</span>
              </>
            ) : (
              <>
                <Plus size={14} className="text-blue-400" />
                <span>Load More Songs</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}