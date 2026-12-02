import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { X, CheckCircle2, Heart, Info, Play, Pause, SkipForward, Loader2 } from "lucide-react";
import api from "./api/axios";
import { usePlayerStore } from "./store/usePlayerStore";
import { useAuthStore } from "./store/useAuthStore";
import { useFavoritesStore } from "./store/useFavoritesStore";
import { useToastStore } from "./store/useToastStore";

// Core shell & initial Explore view (loaded eagerly for fast first paint)
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import HeroBanner from "./components/HeroBanner";
import TopArtists from "./components/TopArtists";
import TopCharts from "./components/TopCharts";
import RightPlayer from "./components/RightPlayer";

// Secondary views & modals (code-split via React.lazy)
const AuthModal = lazy(() => import("./components/AuthModal"));
const FavoritesView = lazy(() => import("./components/FavoritesView"));
const UploadModal = lazy(() => import("./components/UploadModal"));
const PlaylistView = lazy(() => import("./components/PlaylistView"));
const AddToPlaylistModal = lazy(() => import("./components/AddToPlaylistModal"));
const AlbumsView = lazy(() => import("./components/AlbumsView"));
const ArtistsView = lazy(() => import("./components/ArtistsView"));
const RecentView = lazy(() => import("./components/RecentView"));
const GenresView = lazy(() => import("./components/GenresView"));
const RadioView = lazy(() => import("./components/RadioView"));
const PodcastView = lazy(() => import("./components/PodcastView"));
const MyUploadsView = lazy(() => import("./components/MyUploadsView"));
const FullScreenPlayer = lazy(() => import("./components/FullScreenPlayer"));

function ViewLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-gray-400 gap-2.5">
      <Loader2 size={20} className="animate-spin text-blue-500" />
      <span className="text-xs font-medium">Loading view...</span>
    </div>
  );
}

export default function App() {
  const audioRef = useRef(null);
  const [currentView, setCurrentView] = useState("explore");
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [playlistTrackToAdd, setPlaylistTrackToAdd] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Songs Pagination State
  const [tracks, setTracks] = useState([]);
  const [songsPage, setSongsPage] = useState(1);
  const [loadingMoreSongs, setLoadingMoreSongs] = useState(false);
  const [hasMoreSongs, setHasMoreSongs] = useState(true);
  const [activeFilter, setActiveFilter] = useState("");

  const {
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    playbackRate,
    sleepTimer,
    sleepTimerRemaining,
    cancelSleepTimer,
    tickSleepTimer,
    setCurrentTime,
    setDuration,
    togglePlay,
    playNext,
    playPrevious,
    toggleMute,
    setQueue,
  } = usePlayerStore();

  const { isAuthenticated, checkAuth } = useAuthStore();
  const { fetchLikedSongs, toggleLike } = useFavoritesStore();
  const { toast, showToast } = useToastStore();

  // 1. Check existing session ONCE on mount & listen for auth-required events
  useEffect(() => {
    checkAuth();
    const handleOpenAuth = () => setIsAuthOpen(true);
    window.addEventListener("ruvibe:open-auth", handleOpenAuth);
    return () => window.removeEventListener("ruvibe:open-auth", handleOpenAuth);
  }, []);

  // 2. Fetch Initial Songs (Page 1)
  const fetchAllTracks = async () => {
    setActiveFilter("");
    setSongsPage(1);
    try {
      const response = await api.get("/music?page=1&limit=15");
      if (response.data?.musics && response.data.musics.length > 0) {
        setTracks(response.data.musics);
        setQueue(response.data.musics);
        setHasMoreSongs(response.data.hasMore ?? true);
      }
    } catch (err) {
      console.error("Could not fetch tracks:", err);
    }
  };

  useEffect(() => {
    fetchAllTracks();
  }, [isAuthenticated]);

  // Dynamic pagination: Load next batch of songs
  const handleLoadMoreSongs = async () => {
    if (loadingMoreSongs || !hasMoreSongs) return;
    setLoadingMoreSongs(true);
    const nextPage = songsPage + 1;

    try {
      const response = await api.get(`/music?page=${nextPage}&limit=15`);
      const newSongs = response.data?.musics || [];

      if (newSongs.length > 0) {
        setTracks((prev) => {
          const existingIds = new Set(prev.map((t) => t._id));
          const uniqueNew = newSongs.filter((t) => !existingIds.has(t._id));
          const updated = [...prev, ...uniqueNew];
          usePlayerStore.setState({ queue: updated });
          return updated;
        });
        setSongsPage(nextPage);
        setHasMoreSongs(response.data.hasMore ?? newSongs.length >= 15);
      } else {
        setHasMoreSongs(false);
      }
    } catch (err) {
      console.error("Load more tracks error:", err);
    } finally {
      setLoadingMoreSongs(false);
    }
  };

  // 3. Fetch user's liked songs whenever authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchLikedSongs();
    }
  }, [isAuthenticated]);

  // 4. Volume & Playback Rate Synchronization
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.playbackRate = playbackRate || 1.0;
    }
  }, [volume, isMuted, playbackRate]);

  // 5. Sleep Timer Countdown Interval
  useEffect(() => {
    if (!isPlaying || sleepTimerRemaining === null) return;

    if (sleepTimerRemaining <= 0) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      usePlayerStore.setState({ isPlaying: false });
      cancelSleepTimer();
      showToast("🌙 Sleep timer ended. Music paused. Goodnight!", "info");
      return;
    }

    const interval = setInterval(() => {
      tickSleepTimer();
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, sleepTimerRemaining, tickSleepTimer, cancelSleepTimer, showToast]);

  // 6. Global Spotify Desktop Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable
      ) {
        return;
      }

      // Spacebar: Play / Pause
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      }

      // ArrowRight: Next Track
      if (e.key === "ArrowRight") {
        playNext();
      }

      // ArrowLeft: Previous Track
      if (e.key === "ArrowLeft") {
        playPrevious();
      }

      // M Key: Mute / Unmute
      if (e.key === "m" || e.key === "M") {
        toggleMute();
      }

      // L Key: Like / Unlike current song
      if ((e.key === "l" || e.key === "L") && currentTrack) {
        toggleLike(currentTrack);
      }

      // F Key: Toggle Full Screen Ambient Mode
      if (e.key === "f" || e.key === "F") {
        setIsFullScreenOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTrack, togglePlay, playNext, playPrevious, toggleMute, toggleLike]);

  // 7. Filter by Artist Name or Keyword directly in Explore
  const handleFilterMusic = async (filterKeyword) => {
    if (!filterKeyword) return;
    setActiveFilter(filterKeyword);
    setCurrentView("explore");
    try {
      const res = await api.get(
        `/music/search?q=${encodeURIComponent(filterKeyword)}`
      );
      if (res.data?.musics) {
        setTracks(res.data.musics);
        setQueue(res.data.musics);
      }
    } catch (err) {
      console.error("Filter search failed:", err);
    }
  };

  // 8. Show ONLY Songs Uploaded by the Logged-in Artist (Dedicated View)
  const handleShowMyUploads = () => {
    setActiveFilter(null);
    handleNavigateView("my-uploads");
  };

  // 9. Audio synchronization with HTML5 Audio element
  useEffect(() => {
    if (!audioRef.current) return;

    if (currentTrack?.uri) {
      if (audioRef.current.src !== currentTrack.uri) {
        audioRef.current.src = currentTrack.uri;
      }

      if (isPlaying) {
        audioRef.current.play().catch((err) => {
          console.warn("Autoplay was prevented by browser:", err.message);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [currentTrack, isPlaying]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (newTime) => {
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleTrackEnded = () => {
    if (sleepTimer === "end_of_track") {
      if (audioRef.current) audioRef.current.pause();
      usePlayerStore.setState({ isPlaying: false });
      cancelSleepTimer();
      showToast("🌙 Track finished. Sleep timer completed.", "info");
      return;
    }
    playNext();
  };

  const activeCategory =
    currentView === "radio"
      ? "LIVE"
      : currentView === "podcast"
        ? "PODCAST"
        : "MUSIC";

  // ── Sync with Browser Back / Forward Buttons (HTML5 History API) ──
  useEffect(() => {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    const validViews = [
      "explore",
      "albums",
      "artists",
      "radio",
      "podcast",
      "favorites",
      "favourites",
      "recent",
      "genres",
      "my-uploads",
    ];

    if (hash && validViews.includes(hash)) {
      const normalized = hash === "favourites" ? "favorites" : hash;
      setCurrentView(normalized);
      window.history.replaceState({ view: normalized }, "", `#${normalized}`);
    } else {
      setCurrentView("explore");
      window.history.replaceState({ view: "explore" }, "", "#explore");
    }

    const handlePopState = (event) => {
      const targetView = event.state?.view || window.location.hash.replace("#", "") || "explore";
      let normalized = targetView === "favourites" ? "favorites" : targetView;

      if (normalized === "playlist" && !event.state?.selectedPlaylist) {
        normalized = "explore";
      }
      if (normalized === "artist-profile" && !event.state?.selectedArtist) {
        normalized = "explore";
      }

      setCurrentView(normalized);
      setSelectedPlaylist(event.state?.selectedPlaylist || null);
      setSelectedArtist(event.state?.selectedArtist || null);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigateView = (viewName, extraState = {}) => {
    const normalized = viewName === "favourites" ? "favorites" : viewName;
    setCurrentView(normalized);
    setSelectedPlaylist(extraState.playlist || null);
    setSelectedArtist(extraState.artist || null);

    window.history.pushState(
      {
        view: normalized,
        selectedPlaylist: extraState.playlist || null,
        selectedArtist: extraState.artist || null,
      },
      "",
      `#${normalized}`
    );
  };

  return (
    <div className="flex h-dvh w-screen bg-[#11121a] text-white overflow-hidden select-none relative">
      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleTrackEnded}
      />

      {/* Floating Animated Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1c1e2b]/95 backdrop-blur-md text-white text-xs font-semibold px-5 py-3 rounded-full border border-white/10 shadow-2xl flex items-center gap-2.5 animate-bounce">
          {toast.type === "heart" ? (
            <Heart size={16} className="text-red-500 fill-red-500" />
          ) : toast.type === "info" ? (
            <Info size={16} className="text-blue-400" />
          ) : (
            <CheckCircle2 size={16} className="text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Full-Screen Ambient / Karaoke Player Modal */}
      <Suspense fallback={null}>
        <FullScreenPlayer
          isOpen={isFullScreenOpen}
          onClose={() => setIsFullScreenOpen(false)}
          onSeek={handleSeek}
        />
      </Suspense>

      {/* COLUMN 1: Left Sidebar */}
      <Sidebar
        currentView={currentView}
        activeTab={currentView}
        onSelectView={handleNavigateView}
        setActiveTab={handleNavigateView}
        onSelectPlaylist={(pl) => {
          handleNavigateView("playlist", { playlist: pl });
        }}
        onRequireAuth={() => setIsAuthOpen(true)}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* COLUMN 2: Center Dashboard */}
      <div className="flex-1 flex flex-col h-dvh overflow-hidden">
        {/* Navbar */}
        <Navbar
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenUpload={() => setIsUploadOpen(true)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          currentCategory={activeCategory}
          activeCategory={activeCategory}
          onSelectCategory={(tab) => {
            if (tab === "LIVE") handleNavigateView("radio");
            else if (tab === "PODCAST") handleNavigateView("podcast");
            else handleNavigateView("explore");
          }}
          onFilterMusic={handleFilterMusic}
          onSelectArtist={(artist) => {
            const name = typeof artist === "object" ? artist.name : artist;
            handleFilterMusic(name);
          }}
          onShowMyUploads={handleShowMyUploads}
        />

        {/* Scrollable View Area below Navbar */}
        <main className="flex-1 overflow-y-auto px-4 lg:px-8 py-6 pb-24 xl:pb-6 space-y-7 custom-scrollbar">
          {/* VIEW 1: Explore / Home */}
          {currentView === "explore" && (
            <div className="space-y-6">
              {activeFilter && (
                <div className="flex items-center justify-between bg-blue-600/10 border border-blue-500/30 px-4 py-2.5 rounded-2xl">
                  <span className="text-xs font-semibold text-blue-300">
                    Showing tracks for:{" "}
                    <strong className="text-white font-bold">{activeFilter}</strong>
                  </span>
                  <button
                    onClick={fetchAllTracks}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <X size={14} />
                    <span>Clear filter</span>
                  </button>
                </div>
              )}

              <HeroBanner featuredTrack={tracks[0]} allTracks={tracks} />

              {/* Dynamic Top Artists with Pagination */}
              <TopArtists
                onSelectArtist={(artist) => {
                  setSelectedArtist(artist);
                  setCurrentView("artist-profile");
                }}
                onSeeAllArtists={() => handleNavigateView("artists")}
              />

              {/* Dynamic Top Charts with Pagination */}
              <div className="w-full">
                <TopCharts
                  tracks={tracks}
                  activeFilter={activeFilter}
                  onClearFilter={fetchAllTracks}
                  onAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                  onLoadMoreSongs={handleLoadMoreSongs}
                  loadingMoreSongs={loadingMoreSongs}
                  hasMoreSongs={hasMoreSongs}
                />
              </div>
            </div>
          )}

          {/* Secondary Views (Lazy-Loaded) */}
          <Suspense fallback={<ViewLoader />}>
            {/* VIEW 2: Liked Songs */}
            {(currentView === "favorites" || currentView === "favourites") && (
              <FavoritesView
                onAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
              />
            )}

            {/* VIEW 3: Custom Playlist View */}
            {currentView === "playlist" && selectedPlaylist && (
              <PlaylistView
                playlist={selectedPlaylist}
                onBack={() => handleNavigateView("explore")}
              />
            )}

            {/* VIEW 4: Verified Artists Directory */}
            {currentView === "artists" && (
              <ArtistsView
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                onSelectArtist={(artist) => {
                  const name = typeof artist === "object" ? artist.name : artist;
                  handleFilterMusic(name);
                }}
              />
            )}

            {/* VIEW 5: Single Artist Profile View */}
            {currentView === "artist-profile" && selectedArtist && (
              <ArtistsView
                initialArtist={selectedArtist}
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                onBack={() => handleNavigateView("explore")}
              />
            )}

            {/* VIEW 6: Studio Albums Catalog */}
            {currentView === "albums" && (
              <AlbumsView
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
              />
            )}

            {/* VIEW 7: Recently Played History */}
            {currentView === "recent" && <RecentView />}

            {/* VIEW 8: Browse All Genres */}
            {currentView === "genres" && (
              <GenresView
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                onSelectGenre={(genre) => {
                  handleFilterMusic(genre);
                  handleNavigateView("explore");
                }}
              />
            )}

            {/* VIEW 9: Live Streaming Radio Stations */}
            {currentView === "radio" && <RadioView />}

            {/* VIEW 10: Real Podcast Episodes Streaming */}
            {currentView === "podcast" && <PodcastView />}

            {/* VIEW 11: Artist My Uploaded Songs */}
            {currentView === "my-uploads" && (
              <MyUploadsView
                onBack={() => handleNavigateView("explore")}
                onOpenUpload={() => setIsUploadOpen(true)}
                onAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* COLUMN 3: Right Persistent Now Playing Dock */}
      <RightPlayer
        onSeek={handleSeek}
        onOpenFullScreen={() => setIsFullScreenOpen(true)}
      />

      {/* Mobile / Tablet Compact Bottom Mini-Player (< xl) */}
      {currentTrack && (
        <div
          onClick={() => setIsFullScreenOpen(true)}
          className="xl:hidden fixed bottom-3 inset-x-3 z-30 bg-[#181a26]/95 backdrop-blur-xl border border-white/10 rounded-2xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={currentTrack.coverArt || "https://via.placeholder.com/100"}
              alt={currentTrack.title}
              className="w-10 h-10 rounded-xl object-cover shrink-0 bg-[#242738]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-[10px] text-gray-400 truncate">
                {typeof currentTrack.artist === "object"
                  ? currentTrack.artist?.username || currentTrack.artist?.name || "Artist"
                  : currentTrack.artist || currentTrack.artistName || "Artist"}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-md cursor-pointer"
            >
              {isPlaying ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" className="ml-0.5" />
              )}
            </button>
            <button
              onClick={playNext}
              aria-label="Next track"
              className="p-2 rounded-full text-gray-300 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <SkipForward size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Modals (Lazy-Loaded) */}
      <Suspense fallback={null}>
        {playlistTrackToAdd && (
          <AddToPlaylistModal
            isOpen={true}
            track={playlistTrackToAdd}
            onClose={() => setPlaylistTrackToAdd(null)}
            onRequireAuth={() => {
              setPlaylistTrackToAdd(null);
              setIsAuthOpen(true);
            }}
          />
        )}

        <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

        <UploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onUploadSuccess={() => {
            setIsUploadOpen(false);
            fetchAllTracks();
          }}
        />
      </Suspense>
    </div>
  );
}