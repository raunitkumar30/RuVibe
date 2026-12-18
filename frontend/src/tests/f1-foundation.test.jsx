import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { normalizeTrack } from "../utils/normalizeTrack";
import { formatDuration } from "../utils/formatDuration";
import { ProtectedRoute } from "../routes/ProtectedRoute";
import { LoginPage } from "../features/account/AuthPages";
import { ExplorePage } from "../features/explore/ExplorePage";
import { authApi } from "../api/auth.api";
import { discoveryApi } from "../api/discovery.api";
import { catalogApi } from "../api/catalog.api";
import { libraryApi } from "../api/library.api";

function renderWithProviders(ui, { initialEntries = ["/"] } = {}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <GoogleOAuthProvider clientId="test-google-client-id">
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}

describe("F1 Frontend Foundation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("1. normalizeTrack standardizes JioSaavn, upload, preview, and legacy tracks", () => {
    const full = normalizeTrack({
      _id: "507f1f77bcf86cd799439011",
      title: "Midnight Drive",
      artistName: "Arijit Singh",
      artistId: "art_1",
      album: "Night Album",
      albumId: "alb_1",
      duration: 220,
      uri: "https://cdn.example.com/full.mp4",
      source: "jiosaavn",
      providerTrackId: "js_1",
      playbackType: "full",
    });
    expect(full).toMatchObject({
      _id: "507f1f77bcf86cd799439011",
      artist: "Arijit Singh",
      artistId: "art_1",
      albumId: "alb_1",
      playbackType: "full",
      isPlayable: true,
      isPreview: false,
    });

    const legacy = normalizeTrack({
      _id: "507f1f77bcf86cd799439012",
      title: "Old Track",
      uri: "https://cdn.example.com/old.mp4",
      source: "legacy",
    });
    expect(legacy.isPlayable).toBe(false);

    const uploaded = normalizeTrack({
      _id: "507f1f77bcf86cd799439013",
      title: "Indie Song",
      isUploaded: true,
      uri: "https://ik.imagekit.io/song.mp3",
    });
    expect(uploaded.source).toBe("upload");
    expect(uploaded.playbackType).toBe("full");
    expect(uploaded.isPlayable).toBe(true);
  });

  it("2. formatDuration formats seconds cleanly", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(245)).toBe("4:05");
  });

  it("3. ProtectedRoute redirects unauthenticated users to /login", async () => {
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });

    renderWithProviders(
      <Routes>
        <Route
          path="/favourites"
          element={
            <ProtectedRoute>
              <div>Secret Favourites</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Screen</div>} />
      </Routes>,
      { initialEntries: ["/favourites"] }
    );

    expect(await screen.findByText("Login Screen")).toBeInTheDocument();
    expect(screen.queryByText("Secret Favourites")).not.toBeInTheDocument();
  });

  it("4. LoginPage validates inputs and submits credentials to authApi.login", async () => {
    const loginSpy = vi.spyOn(authApi, "login").mockResolvedValue({
      user: { _id: "u1", username: "Raunak", role: "user" },
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<div>Home Explore</div>} />
      </Routes>,
      { initialEntries: ["/login"] }
    );

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "raunak@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: "raunak@example.com",
        password: "secret123",
      });
    });
    expect(await screen.findByText("Home Explore")).toBeInTheDocument();
  });

  it("5. ExplorePage restores authenticated session from authApi.getMe and renders discovery sections", async () => {
    const getMeSpy = vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      role: "artist",
    });
    vi.spyOn(discoveryApi, "getCuratedPlaylists").mockResolvedValue([
      {
        _id: "pl-1",
        slug: "bollywood-hits",
        name: "Bollywood Hits",
        description: "Curated Hindi favourites",
        coverImage: "",
      },
    ]);
    const mixesSpy = vi.spyOn(discoveryApi, "getPersonalizedMixes").mockResolvedValue([
      {
        _id: "mix-1",
        slug: "daily-mix",
        name: "Daily Mix",
        description: "Made for Raunak",
        coverImage: "",
      },
    ]);
    vi.spyOn(catalogApi, "getCharts").mockResolvedValue({
      tracks: [
        {
          _id: "t1",
          title: "Midnight Echo",
          artist: "RuVibe Artist",
          duration: 210,
          source: "upload",
          isPlayable: true,
        },
      ],
    });
    vi.spyOn(catalogApi, "getAlbums").mockResolvedValue([]);
    vi.spyOn(catalogApi, "getTopArtists").mockResolvedValue([]);
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([]);

    renderWithProviders(<ExplorePage />);

    expect(await screen.findByRole("heading", { name: "Explore" })).toBeInTheDocument();
    expect(await screen.findByText("Bollywood Hits")).toBeInTheDocument();
    expect(await screen.findByText("Daily Mix")).toBeInTheDocument();
    expect((await screen.findAllByText("Midnight Echo")).length).toBeGreaterThanOrEqual(1);
    expect(getMeSpy).toHaveBeenCalled();
    expect(mixesSpy).toHaveBeenCalled();
  });
});
