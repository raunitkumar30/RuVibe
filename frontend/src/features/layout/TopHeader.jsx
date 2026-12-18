import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sliders,
  Upload,
  User,
  X,
} from "lucide-react";
import { useUiStore } from "../../stores/ui.store";
import { useLogout, useMe } from "../../hooks/useAuth";
import { PreferencesQuestionnaireModal } from "../../components/shared/PreferencesQuestionnaireModal";
import { ThemeToggle } from "../../components/ui/ThemeToggle";

export function TopHeader() {
  const navigate = useNavigate();
  const { data: user, isLoading } = useMe();
  const logoutMutation = useLogout();
  const isSidebarCollapsed = useUiStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);
  const isMobileSearchActive = useUiStore((s) => s.isMobileSearchActive);
  const setMobileSearchActive = useUiStore((s) => s.setMobileSearchActive);

  const [searchTerm, setSearchTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    setMobileSearchActive(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  if (isMobileSearchActive) {
    return (
      <header className="z-30 flex h-[72px] shrink-0 items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 md:hidden">
        <button
          type="button"
          onClick={() => setMobileSearchActive(false)}
          aria-label="Close search"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <form onSubmit={handleSearchSubmit} className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="search"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search songs, albums, artists..."
            aria-label="Search music"
            className="h-[42px] w-full rounded-[9px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {searchTerm ? (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-2 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </form>
      </header>
    );
  }

  return (
    <header className="z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 lg:px-6">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-9 w-9 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] md:flex min-[1200px]:hidden"
        >
          {isSidebarCollapsed ? (
            <PanelLeftOpen className="h-5 w-5" />
          ) : (
            <PanelLeftClose className="h-5 w-5" />
          )}
        </button>

        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--accent-primary)] text-sm font-bold text-[var(--accent-on-primary)]">
            R
          </span>
          <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">RuVibe</span>
        </Link>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="relative hidden max-w-[512px] flex-1 md:block"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search songs, albums, artists"
          aria-label="Search songs, albums, artists"
          className="h-[42px] w-full rounded-[9px] border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        {searchTerm ? (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-skeleton)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </form>

      <div className="flex items-center gap-2">
        <div className="hidden md:block">
          <ThemeToggle />
        </div>

        <button
          type="button"
          onClick={() => setMobileSearchActive(true)}
          aria-label="Open search"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] md:hidden"
        >
          <Search className="h-5 w-5" />
        </button>

        {isLoading ? (
          <span className="h-9 w-20 animate-pulse rounded-[8px] bg-[var(--bg-skeleton)]" />
        ) : user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Profile menu"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-1.5 pr-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-bold text-[var(--accent-on-primary)]">
                {user.username?.charAt(0)?.toUpperCase() || "U"}
              </span>
              <span className="hidden max-w-[100px] truncate sm:inline">{user.username}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 mt-2 w-52 rounded-[10px] border border-[var(--border-ink)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
              >
                <div className="border-b border-[var(--border-muted)] px-3 py-2">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{user.username}</p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
                </div>

                <Link
                  to="/account"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                >
                  <User className="h-3.5 w-3.5" />
                  Profile
                </Link>

                <Link
                  to="/settings"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setPrefsOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Music preferences
                </button>

                {user.role === "artist" ? (
                  <Link
                    to="/studio"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Artist Studio
                  </Link>
                ) : null}

                <div className="my-1 border-t border-[var(--border-muted)]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    logoutMutation.mutate();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex h-[42px] items-center justify-center rounded-[8px] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            Sign in
          </Link>
        )}
      </div>

      {user ? (
        <PreferencesQuestionnaireModal
          open={prefsOpen}
          onClose={() => setPrefsOpen(false)}
          initialPreferences={user.preferences}
        />
      ) : null}
    </header>
  );
}
