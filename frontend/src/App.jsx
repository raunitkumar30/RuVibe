import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { X, CheckCircle2, Heart, Info, Loader2 } from "lucide-react";
import api from "./api/axios";
import { usePlayerStore } from "./store/usePlayerStore";
import { useAuthStore } from "./store/useAuthStore";
import { useFavoritesStore } from "./store/useFavoritesStore";
import { useToastStore } from "./store/useToastStore";

// Core shell & initial Explore view (loaded eagerly for fast first paint)
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import HeroBanner from "./components/HeroBanner";
import QuickPicks from "./components/QuickPicks";
import TopArtists from "./components/TopArtists";
import TopCharts from "./components/TopCharts";
import ExploreAlbums from "./components/ExploreAlbums";
import AudioPlayback from "./components/AudioPlayback";
import BottomPlayer from "./components/BottomPlayer";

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

function getInitialView() {
  const hash = window.location.hash.replace("#", "").toLowerCase();
  const validViews = [
    "explore",
    "albums",
    "artists",
    "radio",
    "podcast",
    "favorites",
    "recent",
    "genres",
    "my-uploads",
  ];

  if (hash === "favourites") return "favorites";
  return validViews.includes(hash) ? hash : "explore";
}

export default function App() {
  const audioRef = useRef(null);
  const mainRef = useRef(null);
  const catalogRequestRef = useRef(null);
  const [currentView, setCurrentView] = useState(getInitialView);
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [playlistTrackToAdd, setPlaylistTrackToAdd] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Songs Pagination State
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [tracks, setTracks] = useState([]);
  const [songsPage, setSongsPage] = useState(1);
  const [loadingMoreSongs, setLoadingMoreSongs] = useState(false);
  const [hasMoreSongs, setHasMoreSongs] = useState(false);
  const [activeFilter, setActiveFilter] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const languageTabs = ["All", "Hindi", "Punjabi", "English", "Tamil"];

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const toast = useToastStore((state) => state.toast);

  // 1. Check existing session ONCE on mount & listen for auth-required events
  useEffect(() => {
    useAuthStore.getState().checkAuth();
    const handleOpenAuth = () => setIsAuthOpen(true);
    window.addEventListener("ruvibe:open-auth", handleOpenAuth);
    return () => window.removeEventListener("ruvibe:open-auth", handleOpenAuth);
  }, []);

  const requestCatalog = useCallback(async (filter = "") => {
    catalogRequestRef.current?.abort();
    const request = new AbortController();
    catalogRequestRef.current = request;
    try {
      const endpoint = filter ? "/music/search" : "/music";
      const params = filter ? { q: filter } : { page: 1, limit: 15 };
      const { data } = await api.get(endpoint, { params, signal: request.signal });
      if (request.signal.aborted) return;
      const songs = data.musics ?? [];
      setTracks(songs);
      setCatalogStatus("ready");
      setSongsPage(1);
      setHasMoreSongs(!filter && (data.hasMore ?? songs.length >= 15));
      const player = usePlayerStore.getState();
      if (!player.queue.length) player.setQueue(songs);
    } catch (err) {
      if (!request.signal.aborted) {
        setTracks([]);
        setCatalogStatus("error");
        console.error("Could not fetch tracks:", err);
      }
    } finally {
      if (catalogRequestRef.current === request) catalogRequestRef.current = null;
    }
  }, []);

  useEffect(() => {
    requestCatalog();
    return () => catalogRequestRef.current?.abort();
  }, [requestCatalog]);

  const fetchAllTracks = (filter = "") => {
    setCatalogStatus("loading");
    setActiveFilter(filter);
    setHasMoreSongs(false);
    setLoadingMoreSongs(false);
    requestCatalog(filter);
  };

  const handleLoadMoreSongs = async () => {
    if (catalogRequestRef.current || !hasMoreSongs) return;
    const request = new AbortController();
    catalogRequestRef.current = request;
    setLoadingMoreSongs(true);
    const nextPage = songsPage + 1;
    try {
      const { data } = await api.get("/music", {
        params: { page: nextPage, limit: 15 },
        signal: request.signal,
      });
      if (request.signal.aborted) return;
      const newSongs = data.musics ?? [];
      const existingIds = new Set(tracks.map((track) => track._id));
      const updated = [...tracks, ...newSongs.filter((track) => !existingIds.has(track._id))];
      setTracks(updated);
      setSongsPage(nextPage);
      setHasMoreSongs(newSongs.length > 0 && (data.hasMore ?? newSongs.length >= 15));
      const player = usePlayerStore.getState();
      if (player.queue === tracks) player.setQueue(updated);
    } catch (err) {
      if (!request.signal.aborted) console.error("Could not load more tracks:", err);
    } finally {
      if (catalogRequestRef.current === request) {
        catalogRequestRef.current = null;
        setLoadingMoreSongs(false);
      }
    }
  };

  useEffect(() => {
    if (isAuthenticated) useFavoritesStore.getState().fetchLikedSongs();
  }, [isAuthenticated]);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [currentView, selectedAlbum, selectedArtist, selectedPlaylist]);

  // 6. Global Spotify Desktop Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.target?.closest?.("input, textarea, button, select, a[href]") ||
        e.target?.isContentEditable
      ) {
        return;
      }

      const { currentTrack, togglePlay, playNext, playPrevious, toggleMute } = usePlayerStore.getState();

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
        useFavoritesStore.getState().toggleLike(currentTrack);
      }

      // F Key: Toggle Full Screen Ambient Mode
      if (e.key === "f" || e.key === "F") {
        setIsFullScreenOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleFilterMusic = (filterKeyword, language = "All") => {
    if (!filterKeyword) return;
    if (currentView !== "explore") handleNavigateView("explore");
    setSelectedLanguage(language);
    fetchAllTracks(filterKeyword);
  };

  const handleShowMyUploads = () => handleNavigateView("my-uploads");

  const handleSeek = useCallback((time) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = time;
      usePlayerStore.getState().setCurrentTime(audio.currentTime);
    }
  }, []);

  const activeCategory =
    currentView === "radio"
      ? "LIVE"
      : currentView === "podcast"
        ? "PODCAST"
        : "MUSIC";

  // ── Sync with Browser Back / Forward Buttons (HTML5 History API) ──
  useEffect(() => {
    const view = getInitialView();
    window.history.replaceState({ view }, "", "#" + view);

    const handlePopState = (event) => {
      const targetView = event.state?.view || window.location.hash.replace("#", "") || "explore";
      let normalized = targetView === "favourites" ? "favorites" : targetView;

      if (normalized === "playlist" && !event.state?.selectedPlaylist) {
        normalized = "explore";
      }
      if (normalized === "artist-profile" && !event.state?.selectedArtist) {
        normalized = "explore";
      }
      if (normalized === "album-detail" && !event.state?.selectedAlbum) {
        normalized = "explore";
      }

      setCurrentView(normalized);
      setSelectedPlaylist(event.state?.selectedPlaylist || null);
      setSelectedArtist(event.state?.selectedArtist || null);
      setSelectedAlbum(event.state?.selectedAlbum || null);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigateView = (viewName, extraState = {}) => {
    const normalized = viewName === "favourites" ? "favorites" : viewName;
    setCurrentView(normalized);
    setSelectedPlaylist(extraState.playlist || null);
    setSelectedArtist(extraState.artist || null);
    setSelectedAlbum(extraState.album || null);

    window.history.pushState(
      {
        view: normalized,
        selectedPlaylist: extraState.playlist || null,
        selectedArtist: extraState.artist || null,
        selectedAlbum: extraState.album || null,
      },
      "",
      `#${normalized}`
    );
  };

  return (
    <div className="safe-area flex flex-col h-dvh w-full bg-[#11121a] text-white overflow-hidden select-none relative">
      <AudioPlayback audioRef={audioRef} />

      {/* Floating Animated Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 max-w-[calc(100%-2rem)] w-max z-50 bg-[#1c1e2b] text-white text-xs font-semibold px-5 py-3 rounded-full border border-white/10 shadow-2xl flex items-center gap-2.5">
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
        {isFullScreenOpen && (
          <FullScreenPlayer
            isOpen
            onClose={() => setIsFullScreenOpen(false)}
            onSeek={handleSeek}
          />
        )}
      </Suspense>

      {/* Top Shell: Sidebar + Center Dashboard */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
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
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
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
            onShowMyUploads={handleShowMyUploads}
          />

          {/* Scrollable View Area below Navbar */}
          <main ref={mainRef} className="@container flex-1 min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain px-3 sm:px-5 xl:px-8 py-4 sm:py-6 space-y-7 custom-scrollbar">
            {/* VIEW 1: Explore / Home */}
            {currentView === "explore" && (
              <div className="space-y-7">
                {activeFilter && (
                  <div className="flex items-center justify-between gap-3 bg-blue-600/10 border border-blue-500/30 px-4 py-2.5 rounded-2xl">
                    <span className="min-w-0 wrap-anywhere text-xs font-semibold text-blue-300">
                      Showing tracks for:{" "}
                      <strong className="text-white font-bold">{activeFilter}</strong>
                    </span>
                    <button
                      onClick={() => {
                        setSelectedLanguage("All");
                        fetchAllTracks();
                      }}
                      className="flex shrink-0 items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <X size={14} />
                      <span>Clear filter</span>
                    </button>
                  </div>
                )}

                <HeroBanner featuredTrack={tracks[0]} allTracks={tracks} />

                {/* 1. Quick Picks 3x2 Grid */}
                <QuickPicks tracks={tracks.slice(0, 6)} />

                {/* 2. Explore Albums Horizontal Shelf (6 cards) */}
                <ExploreAlbums
                  onSelectAlbum={(album) =>
                    handleNavigateView("album-detail", { album })
                  }
                  onSeeAllAlbums={() => handleNavigateView("albums")}
                />

                {/* 3. Full-Width Top Charts with Language Chips beside heading */}
                <TopCharts
                  tracks={tracks}
                  catalogStatus={catalogStatus}
                  activeFilter={activeFilter}
                  onAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                  onLoadMoreSongs={handleLoadMoreSongs}
                  loadingMoreSongs={loadingMoreSongs}
                  hasMoreSongs={hasMoreSongs}
                  languageTabs={languageTabs}
                  selectedLanguage={selectedLanguage}
                  onSelectLanguage={(lang) => {
                    setSelectedLanguage(lang);
                    if (lang === "All") {
                      fetchAllTracks();
                    } else {
                      handleFilterMusic(`${lang} hits`, lang);
                    }
                  }}
                />

                {/* 4. Dynamic Top Artists */}
                <TopArtists
                  onSelectArtist={(artist) => {
                    handleNavigateView("artist-profile", { artist });
                  }}
                  onSeeAllArtists={() => handleNavigateView("artists")}
                />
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

            {/* VIEW 6B: Single Album Detail from Explore */}
            {currentView === "album-detail" && selectedAlbum && (
              <AlbumsView
                initialAlbum={selectedAlbum}
                onBack={() => handleNavigateView("explore")}
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
              />
            )}

            {/* VIEW 7: Recently Played History */}
            {currentView === "recent" && <RecentView />}

            {/* VIEW 8: Browse All Genres */}
            {currentView === "genres" && (
              <GenresView
                onOpenAddToPlaylist={(track) => setPlaylistTrackToAdd(track)}
                onSelectGenre={handleFilterMusic}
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
      </div>

      {/* Persistent Bottom Player Bar */}
      <BottomPlayer
        onSeek={handleSeek}
        onOpenFullScreen={() => setIsFullScreenOpen(true)}
      />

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

        {isAuthOpen && <AuthModal isOpen onClose={() => setIsAuthOpen(false)} />}

        {isUploadOpen && (
          <UploadModal
            isOpen
            onClose={() => setIsUploadOpen(false)}
            onUploadSuccess={() => {
              setIsUploadOpen(false);
              fetchAllTracks();
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
