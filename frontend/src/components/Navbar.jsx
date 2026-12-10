import { useState, useEffect, useRef } from "react";
import {
  Search,
  LogOut,
  User as UserIcon,
  Play,
  X,
  Loader2,
  Upload,
  Music,
  Mic,
  Radio,
  Users,
  PanelRightClose,
  PanelRightOpen,
  ChevronDown,
  Sparkles,
  Headphones,
  Trash2,
  Menu,
} from "lucide-react";
import api from "../api/axios";
import { useAuthStore } from "../store/useAuthStore";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../store/usePlayerStore";
import { useToastStore } from "../store/useToastStore";

export default function Navbar({
  onOpenAuth,
  onOpenUpload,
  currentCategory = "MUSIC",
  activeCategory,
  onSelectCategory,
  onFilterMusic,
  onShowMyUploads,
  isPlayerCollapsed = false,
  onTogglePlayerCollapse,
  onOpenMobileMenu,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilterTab, setActiveFilterTab] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState(null);

  // Result Buckets
  const [songResults, setSongResults] = useState([]);
  const [artistResults, setArtistResults] = useState([]);
  const [podcastResults, setPodcastResults] = useState([]);
  const [radioResults, setRadioResults] = useState([]);

  const searchContainerRef = useRef(null);
  const profileDropdownRef = useRef(null);

  const { user, isAuthenticated, logout, becomeArtist } = useAuthStore();
  const { playTrack, clearRecent } = usePlayerStore(useShallow((state) => ({ playTrack: state.playTrack, clearRecent: state.clearRecent })));
  const { showToast } = useToastStore();

  const renderUserAvatar = (sizeClass) => {
    if (user?.avatar && user.avatar !== failedAvatar) {
      return (
        <img
          src={user.avatar}
          alt={user?.username || "User avatar"}
          referrerPolicy="no-referrer"
          onError={() => setFailedAvatar(user.avatar)}
          className={`${sizeClass} rounded-full object-cover shrink-0 border border-white/10`}
        />
      );
    }

    return (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm shadow-blue-500/20`}
      >
        {user?.username ? user.username[0].toUpperCase() : "U"}
      </div>
    );
  };

  const mainTabs = ["MUSIC", "PODCAST", "LIVE"];
  const currentTab = (activeCategory || currentCategory || "MUSIC").toUpperCase();

  const searchTabs = [
    { id: "all", label: "All", icon: Search },
    { id: "songs", label: "Songs", icon: Music },
    { id: "artists", label: "Artists", icon: Users },
    { id: "podcasts", label: "Podcasts", icon: Mic },
    { id: "radio", label: "Radio", icon: Radio },
  ];

  useEffect(() => {
    const query = searchTerm.trim();
    if (!query) return;

    const request = new AbortController();
    const timer = setTimeout(async () => {
      const search = async (path, limit, key, setResults) => {
        try {
          const { data } = await api.get(path, {
            params: { q: query, limit },
            signal: request.signal,
          });
          if (!request.signal.aborted) setResults((data[key] ?? []).slice(0, limit));
        } catch (error) {
          if (!request.signal.aborted) console.error("Search request failed:", error);
        }
      };

      await Promise.all([
        search("/music/search", 10, "musics", setSongResults),
        search("/music/top-artists", 5, "artists", setArtistResults),
        search("/music/podcasts", 5, "episodes", setPodcastResults),
        search("/music/radio-stations", 5, "stations", setRadioResults),
      ]);
      if (!request.signal.aborted) setIsSearching(false);
    }, 300);

    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [searchTerm]);

  // 2. Click outside & Escape listener
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(e.target)
      ) {
        setShowProfileDropdown(false);
      }
    }

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setShowDropdown(false);
        setShowProfileDropdown(false);
      }
    }

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSelectTrack = (track, queueList) => {
    playTrack(track, queueList);
    setShowDropdown(false);
    showToast(`Playing "${track.title}"`);
  };

  const handleSelectArtist = (artist) => {
    const artistName = typeof artist === "object" ? artist.name : artist;
    onFilterMusic?.(artistName);
    setShowDropdown(false);
  };

  const handleSearchChange = (value) => {
    if (value === searchTerm) return;
    setSearchTerm(value);
    const hasQuery = Boolean(value.trim());
    setIsSearching(hasQuery);
    setSongResults([]);
    setArtistResults([]);
    setPodcastResults([]);
    setRadioResults([]);
    setShowDropdown(hasQuery);
  };

  const handleSearchSubmit = (e) => {
    if (e.key === "Enter" && searchTerm.trim()) {
      if (onFilterMusic) onFilterMusic(searchTerm.trim());
      setShowDropdown(false);
    }
  };

  const handleClearHistory = () => {
    clearRecent();
    showToast("Listening history cleared successfully", "info");
    setShowProfileDropdown(false);
  };

  const hasResults =
    songResults.length > 0 ||
    artistResults.length > 0 ||
    podcastResults.length > 0 ||
    radioResults.length > 0;

  return (
    <header className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 h-16 lg:h-20 lg:gap-4 shrink-0 relative z-40 border-b border-white/5">
      {/* 1. Mobile Menu + Category Switcher */}
      <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <Menu size={20} />
          </button>
        )}
        <div className="hidden md:flex items-center gap-5">
          {mainTabs.map((tab) => {
            const isActive = currentTab === tab;
            return (
              <button
                key={tab}
                onClick={() => onSelectCategory && onSelectCategory(tab)}
                className={`text-xs font-bold tracking-widest transition-all cursor-pointer relative pb-2 pt-1 ${isActive
                  ? "text-white font-extrabold"
                  : "text-gray-400 hover:text-gray-200"
                  }`}
              >
                <span>{tab}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-blue-500 rounded-full shadow-[0_0_12px_rgba(59,130,246,0.85)] transition-all duration-300" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Floating Live Search Bar with Filter Pills & Dropdown */}
      <div ref={searchContainerRef} className="relative flex-1 min-w-0 md:mx-auto md:max-w-xl">
        <div className="relative flex items-center">
          <Search
            size={15}
            className="absolute left-3 sm:left-4 text-gray-400 pointer-events-none"
          />

          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchSubmit}
            onFocus={() => {
              if (searchTerm.trim()) setShowDropdown(true);
            }}
            aria-label="Search music, podcasts and radio"
            className="w-full bg-[#181a24] text-base md:text-sm text-white placeholder-gray-500 pl-9 sm:pl-11 pr-8 sm:pr-10 py-2 sm:py-2.5 rounded-full border border-white/5 focus:outline-none focus:border-blue-500/50 transition-colors shadow-inner"
          />

          {isSearching ? (
            <Loader2
              size={14}
              className="absolute right-3 sm:right-4 text-blue-500 animate-spin"
            />
          ) : searchTerm ? (
            <button
              onClick={() => handleSearchChange("")}
              aria-label="Clear search"
              className="absolute right-3 sm:right-4 text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        {/* Live Search Floating Results Dropdown */}
        {showDropdown && (
          <div className="fixed inset-x-3 top-16 md:inset-x-auto md:absolute md:top-full md:mt-2 md:left-0 md:w-[min(34rem,calc(100vw-2rem))] bg-[#161722] border border-white/10 rounded-2xl shadow-xl z-50 max-h-[min(30rem,calc(100dvh-7.5rem))] overflow-y-auto overscroll-contain custom-scrollbar animate-fadeIn">
            {/* Filter Tabs Header */}
            <div className="flex items-center gap-1.5 p-2.5 border-b border-white/5 bg-[#12131d]/90 sticky top-0 z-10 overflow-x-auto">
              {searchTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeFilterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveFilterTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${isActive
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30"
                      : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
                      }`}
                  >
                    <Icon size={12} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Results Content */}
            <div className="p-2 space-y-4">
              {/* SECTION: ARTISTS */}
              {(activeFilterTab === "all" || activeFilterTab === "artists") &&
                artistResults.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-2 mb-2">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Users size={12} className="text-blue-400" />
                        Artists ({artistResults.length})
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 px-1">
                      {artistResults.map((artist) => (
                        <div
                          key={artist.id || artist.name}
                          onClick={() => handleSelectArtist(artist)}
                          className="flex items-center gap-3 p-2 rounded-xl bg-white/5 hover:bg-blue-600/15 border border-white/5 hover:border-blue-500/30 cursor-pointer transition-all group"
                        >
                          <img
                            loading="lazy"
                            decoding="async"
                            src={artist.avatar || "https://via.placeholder.com/100"}
                            alt={artist.name}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
                              {artist.name}
                            </p>
                            <span className="text-[10px] text-gray-400">
                              {artist.genre || "Artist"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* SECTION: SONGS */}
              {(activeFilterTab === "all" || activeFilterTab === "songs") &&
                songResults.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-2 mb-1.5">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Music size={12} className="text-blue-400" />
                        Songs ({songResults.length})
                      </span>
                    </div>

                    <div className="space-y-1">
                      {songResults.map((song) => {
                        const songArtist =
                          typeof song.artist === "object"
                            ? song.artist?.username
                            : song.artist || "Artist";

                        return (
                          <div
                            key={song._id}
                            onClick={() => handleSelectTrack(song, songResults)}
                            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group"
                          >
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#242738] shrink-0">
                              <img
                                loading="lazy"
                                decoding="async"
                                src={song.coverArt || "https://via.placeholder.com/100"}
                                alt={song.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <Play size={14} fill="currentColor" />
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
                                {song.title}
                              </p>
                              <p className="text-[10px] text-gray-400 truncate">
                                {songArtist} • {song.album || "Track"}
                              </p>
                            </div>

                            {song.duration && (
                              <span className="text-[10px] font-mono text-gray-500 pr-2">
                                {Math.floor(song.duration / 60)}:
                                {String(Math.floor(song.duration % 60)).padStart(2, "0")}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* SECTION: PODCASTS */}
              {(activeFilterTab === "all" || activeFilterTab === "podcasts") &&
                podcastResults.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-2 mb-1.5">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Mic size={12} className="text-purple-400" />
                        Podcasts ({podcastResults.length})
                      </span>
                    </div>

                    <div className="space-y-1">
                      {podcastResults.map((ep) => (
                        <div
                          key={ep._id}
                          onClick={() => handleSelectTrack(ep, podcastResults)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group"
                        >
                          <img
                            loading="lazy"
                            decoding="async"
                            src={ep.coverArt || "https://via.placeholder.com/100"}
                            alt={ep.title}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate group-hover:text-purple-400 transition-colors">
                              {ep.title}
                            </p>
                            <p className="text-[10px] text-gray-400 truncate">
                              {ep.showTitle || ep.artist}
                            </p>
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                            Episode
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* SECTION: RADIO STATIONS */}
              {(activeFilterTab === "all" || activeFilterTab === "radio") &&
                radioResults.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between px-2 mb-1.5">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Radio size={12} className="text-emerald-400" />
                        Live Radio ({radioResults.length})
                      </span>
                    </div>

                    <div className="space-y-1">
                      {radioResults.map((st) => (
                        <div
                          key={st._id}
                          onClick={() => handleSelectTrack(st, radioResults)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group"
                        >
                          <img
                            loading="lazy"
                            decoding="async"
                            src={st.coverArt || "https://via.placeholder.com/100"}
                            alt={st.title}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
                              {st.title}
                            </p>
                            <p className="text-[10px] text-gray-400 truncate">
                              {st.country || "Worldwide"} • {st.genre || "Live"}
                            </p>
                          </div>
                          <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            Live
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Fallback empty view */}
              {!hasResults && !isSearching && (
                <div className="p-8 text-center text-gray-500 text-xs">
                  <Search size={24} className="mx-auto mb-2 opacity-30" />
                  <p>No results found for &ldquo;{searchTerm}&rdquo;</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Try searching by song, artist name, or podcast episode.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Action Controls: Panel Toggle & Interactive Profile Dropdown */}
      <div className="col-start-2 row-start-1 justify-self-end flex items-center gap-2 sm:gap-3.5 shrink-0">
        {/* Panel Toggle */}
        {onTogglePlayerCollapse && (
          <button
            onClick={onTogglePlayerCollapse}
            title={isPlayerCollapsed ? "Show Now Playing View" : "Hide Now Playing View"}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer p-1.5 rounded-xl hover:bg-white/5"
          >
            {isPlayerCollapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
          </button>
        )}

        {/* Profile Pill with Animated Dropdown */}
        {isAuthenticated ? (
          <div className="relative" ref={profileDropdownRef}>
            <button
              onClick={() => setShowProfileDropdown((prev) => !prev)}
              className="flex items-center gap-1.5 sm:gap-2.5 bg-[#181a24] hover:bg-[#1e202e] p-1 sm:p-1.5 pr-2 sm:pr-3 rounded-full border border-white/5 hover:border-white/10 transition-all cursor-pointer group shadow-md"
            >
              {renderUserAvatar("w-7 h-7")}
              <div className="hidden sm:flex min-w-0 max-w-24 lg:max-w-32 flex-col text-left">
                <span className="text-xs font-semibold text-white leading-tight truncate group-hover:text-blue-400 transition-colors">
                  {user?.username}
                </span>
                <span className="text-[9px] text-blue-400 font-medium uppercase tracking-wider">
                  {user?.role === "artist" ? "Artist" : "Listener"}
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`text-gray-400 transition-transform duration-200 ${showProfileDropdown ? "rotate-180 text-blue-400" : ""
                  }`}
              />
            </button>

            {/* Dropdown Menu */}
            {showProfileDropdown && (
              <div className="absolute right-0 mt-2.5 w-64 max-w-[calc(100vw-1.5rem)] bg-[#161722] max-h-[calc(100dvh-4rem)] overflow-y-auto border border-white/10 rounded-2xl p-2.5 shadow-2xl z-50 animate-fadeIn space-y-1">
                {/* User Header Profile Card */}
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 mb-1.5">
                  <div className="flex items-center gap-2.5">
                    {renderUserAvatar("w-8 h-8")}
                    <div className="overflow-hidden">
                      <p className="text-xs font-bold text-white truncate">{user?.username}</p>
                      <p className="text-[10px] text-gray-400 truncate">{user?.email}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md w-fit">
                    {user?.role === "artist" ? (
                      <>
                        <Sparkles size={11} />
                        <span>Verified Artist Studio</span>
                      </>
                    ) : (
                      <>
                        <Headphones size={11} />
                        <span>Music Listener</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Artist Studio Actions (for Artists) */}
                {user?.role === "artist" ? (
                  <>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        if (onShowMyUploads) {
                          onShowMyUploads();
                        } else if (onFilterMusic) {
                          onFilterMusic(user.username);
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                    >
                      <Music size={14} className="text-blue-400" />
                      <span>My Uploaded Songs</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        if (onOpenUpload) onOpenUpload();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                    >
                      <Upload size={14} className="text-emerald-400" />
                      <span>Upload New Track</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={async () => {
                      setShowProfileDropdown(false);
                      const res = await becomeArtist();
                      if (res.success) {
                        showToast("Welcome to Artist Studio! You can now upload tracks.");
                      } else {
                        showToast(res.message || "Could not upgrade account", "error");
                      }
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:text-emerald-200 hover:bg-emerald-500/10 transition-all text-left cursor-pointer"
                  >
                    <Upload size={14} className="text-emerald-400" />
                    <span>Unlock Artist Studio</span>
                  </button>
                )}

                {/* Listener Curation Actions (available to both Listeners & Artists) */}
                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    const moods = [
                      "Chill Hits",
                      "Pop Hits",
                      "Acoustic Vibes",
                      "Trending Today",
                      "Top 50 Global",
                      "Hip Hop",
                    ];
                    const randomMood = moods[Math.floor(Math.random() * moods.length)];
                    if (onFilterMusic) onFilterMusic(randomMood);
                    showToast(`✨ Curating ${randomMood} for you!`, "info");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                >
                  <Sparkles size={14} className="text-purple-400" />
                  <span>Curate Music for Me</span>
                </button>

                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    if (onFilterMusic) onFilterMusic("Top Charts");
                    showToast("Loaded daily personalized mix", "info");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                >
                  <Headphones size={14} className="text-blue-400" />
                  <span>Daily Flow Mix</span>
                </button>

                {/* Clear Listening History */}
                <button
                  onClick={handleClearHistory}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all text-left cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>Clear Listening Cache</span>
                </button>

                <div className="h-px bg-white/5 my-1" />

                {/* Logout Button */}
                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    logout();
                    showToast("Signed out successfully");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all text-left cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-2.5 sm:px-4 py-2 rounded-full shadow-lg shadow-blue-500/20 transition-all active:scale-95 cursor-pointer"
          >
            <UserIcon size={14} className="hidden sm:block" />
            <span className="whitespace-nowrap">Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}