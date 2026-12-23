import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TopHeader } from "../features/layout/TopHeader";
import { SearchPage } from "../features/search/SearchPage";
import { PlaylistsPage } from "../features/playlists/PlaylistsPage";
import { SignInPage } from "../features/account/SignInPage";
import { ArtistDetailPage } from "../features/artists/ArtistDetailPage";
import { authApi } from "../api/auth.api";
import { catalogApi } from "../api/catalog.api";
import { discoveryApi } from "../api/discovery.api";
import { libraryApi } from "../api/library.api";
import { playlistApi } from "../api/playlist.api";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";
import { addRecentSearch, getRecentSearches } from "../utils/recentSearches";

function renderWithRouter(ui, initialEntries = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <GoogleOAuthProvider clientId="test-client-id">
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}

describe("F19 Unified Live Search", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    usePlayerStore.setState({
      status: PLAYBACK_STATUS.IDLE,
      currentTrack: null,
      queue: [],
    });
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });
  });

  it("1. Shows recent & popular suggestions on focus, enforces max 10 recent searches, and supports removal", () => {
    for (let i = 1; i <= 12; i += 1) {
      addRecentSearch(`Query ${i}`);
    }
    expect(getRecentSearches()).toHaveLength(10);

    renderWithRouter(<TopHeader />);
    const input = screen.getByRole("searchbox");
    fireEvent.focus(input);

    expect(screen.getByText("Recent searches")).toBeInTheDocument();
    expect(screen.getByText("Popular searches")).toBeInTheDocument();
    expect(screen.getByText("Query 12")).toBeInTheDocument();
    expect(screen.queryByText("Query 1")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove Query 12 from recent searches" }));
    expect(screen.queryByText("Query 12")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(getRecentSearches()).toHaveLength(0);
  });

  it("2. Live dropdown searches after 2 chars, shares cache with SearchPage, and does not save incomplete typing", async () => {
    const searchSpy = vi.spyOn(catalogApi, "search").mockResolvedValue({
      musics: [
        {
          _id: "track_jb_1",
          title: "Peaches",
          artist: "Justin Bieber",
          duration: 198,
          uri: "https://cdn.example.com/peaches.mp4",
          isPlayable: true,
        },
      ],
      artists: [{ id: "art_jb", name: "Justin Bieber" }],
      albums: [{ _id: "alb_jb", title: "Justice", artistName: "Justin Bieber" }],
      playlists: [{ _id: "pl_desi", slug: "desi-hits", name: "Desi Hits", trackCount: 50 }],
      hasMore: false,
    });

    renderWithRouter(
      <>
        <TopHeader />
        <Routes>
          <Route path="/" element={<div>Explore Home</div>} />
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </>,
      ["/"]
    );

    const input = screen.getByRole("searchbox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "J" } });
    // Less than 2 chars -> should not call API
    expect(searchSpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "Justin Bieber" } });

    await waitFor(
      () => {
        expect(searchSpy).toHaveBeenCalledTimes(1);
      },
      { timeout: 1500 }
    );

    expect(await screen.findByText("Top result")).toBeInTheDocument();
    expect(screen.getByText("Peaches")).toBeInTheDocument();
    expect(screen.getByText("Justice")).toBeInTheDocument();
    expect(screen.getByText("Desi Hits")).toBeInTheDocument();

    // Incomplete typing must NOT be saved to recent searches
    expect(getRecentSearches()).toHaveLength(0);

    // Click "See all results" -> navigates to /search?q=Justin%20Bieber and reuses cached page 1
    fireEvent.click(screen.getByText(/See all results for/i));

    expect(await screen.findByText('Results for "Justin Bieber"')).toBeInTheDocument();
    expect(searchSpy).toHaveBeenCalledTimes(1);
    expect(getRecentSearches()).toContain("Justin Bieber");
  });

  it("3. Supports keyboard navigation (ArrowDown + Enter) and Escape to close dropdown", async () => {
    vi.spyOn(catalogApi, "search").mockResolvedValue({
      musics: [
        {
          _id: "track_saiyaara",
          title: "Saiyaara",
          artist: "Mohit Chauhan",
          duration: 240,
          uri: "https://cdn.example.com/saiyaara.mp4",
          isPlayable: true,
        },
      ],
      artists: [],
      albums: [],
      playlists: [],
      hasMore: false,
    });

    renderWithRouter(
      <>
        <TopHeader />
        <Routes>
          <Route path="/" element={<div>Explore Home</div>} />
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </>,
      ["/"]
    );

    const input = screen.getByRole("searchbox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Saiyaara" } });

    expect(await screen.findByText("Top result")).toBeInTheDocument();

    // ArrowDown highlights Top result (Saiyaara), Enter starts playback
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(usePlayerStore.getState().currentTrack?._id).toBe("track_saiyaara");

    // Re-open and press Escape -> closes dropdown
    fireEvent.focus(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("4. Redirects unauthenticated user to /login with login-required notice when creating a playlist", async () => {
    vi.spyOn(playlistApi, "getMyPlaylists").mockResolvedValue([]);
    vi.spyOn(libraryApi, "getLibrary").mockResolvedValue({});
    vi.spyOn(discoveryApi, "getCuratedPlaylists").mockResolvedValue([]);

    renderWithRouter(
      <Routes>
        <Route path="/playlists" element={<PlaylistsPage />} />
        <Route path="/login" element={<SignInPage />} />
      </Routes>,
      ["/playlists"]
    );

    const newBtn = await screen.findByRole("button", { name: "New playlist" });
    fireEvent.click(newBtn);

    expect(
      await screen.findByText("Sign in required to create a playlist.")
    ).toBeInTheDocument();
  });

  it("5. Clicking a searched artist with a numeric provider ID opens ArtistDetailPage with their real name", async () => {
    vi.spyOn(catalogApi, "getTopArtists").mockResolvedValue([]);
    vi.spyOn(catalogApi, "getAlbums").mockResolvedValue([]);
    vi.spyOn(catalogApi, "search").mockResolvedValue({
      musics: [
        {
          _id: "track_jb_1",
          title: "Peaches",
          artist: "Justin Bieber",
          duration: 198,
          uri: "https://cdn.example.com/peaches.mp4",
          isPlayable: true,
        },
      ],
      artists: [{ id: "459320", name: "Justin Bieber", avatar: "https://cdn.example.com/jb.jpg" }],
      albums: [],
      playlists: [],
      hasMore: false,
    });

    renderWithRouter(
      <>
        <TopHeader />
        <Routes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/artists/:id" element={<ArtistDetailPage />} />
        </Routes>
      </>,
      ["/"]
    );

    const input = screen.getByRole("searchbox");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Justin Bieber" } });

    const artistBtns = await screen.findAllByRole("option", {
      name: /Justin Bieber.*Artist/i,
    });
    fireEvent.click(artistBtns[0]);

    expect(
      await screen.findByRole("heading", { name: "Justin Bieber" })
    ).toBeInTheDocument();
  });
});
