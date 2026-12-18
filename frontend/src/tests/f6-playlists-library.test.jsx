import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PlaylistsPage } from "../features/playlists/PlaylistsPage";
import { PlaylistDetailPage } from "../features/playlists/PlaylistDetailPage";
import { FavouritesPage } from "../features/library/FavouritesPage";
import { RecentPage } from "../features/library/RecentPage";
import { authApi } from "../api/auth.api";
import { playlistApi } from "../api/playlist.api";
import { discoveryApi } from "../api/discovery.api";
import { libraryApi } from "../api/library.api";

function renderWithRouter(ui, initialEntries = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F6 Playlists, Favourites & Recent", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      username: "Raunak",
      role: "user",
    });
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([]);
    vi.spyOn(libraryApi, "getLibrary").mockResolvedValue({
      savedPlaylists: [],
      followedArtists: [],
    });
  });

  it("1. PlaylistsPage lists user playlists and creates a new playlist", async () => {
    vi.spyOn(playlistApi, "getMyPlaylists").mockResolvedValue([
      { _id: "pl_1", name: "Road Trip", musics: [] },
    ]);
    const createSpy = vi.spyOn(playlistApi, "createPlaylist").mockResolvedValue({
      _id: "pl_2",
      name: "Night Vibes",
      musics: [],
    });

    renderWithRouter(
      <Routes>
        <Route path="/playlists" element={<PlaylistsPage />} />
        <Route path="/playlists/:id" element={<div>Created Playlist Detail</div>} />
      </Routes>,
      ["/playlists"]
    );

    expect(await screen.findByText("Road Trip")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /new playlist/i }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Night Vibes" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({ name: "Night Vibes", description: "" });
    });
    expect(await screen.findByText("Created Playlist Detail")).toBeInTheDocument();
  });

  it("2. PlaylistDetailPage renders curated playlist and toggles save to library", async () => {
    vi.spyOn(discoveryApi, "getCuratedPlaylistBySlug").mockResolvedValue({
      _id: "507f1f77bcf86cd799439099",
      slug: "bollywood-hits",
      name: "Bollywood Hits",
      isSystem: true,
      musics: [
        {
          _id: "t1",
          title: "Kesariya",
          artist: "Arijit Singh",
          duration: 268,
          uri: "https://cdn.example.com/k.mp4",
          isPlayable: true,
        },
      ],
    });
    const saveSpy = vi
      .spyOn(libraryApi, "toggleSavePlaylist")
      .mockResolvedValue({ isSaved: true });

    renderWithRouter(
      <Routes>
        <Route path="/playlists/:id" element={<PlaylistDetailPage />} />
      </Routes>,
      ["/playlists/bollywood-hits"]
    );

    expect(await screen.findByText("Bollywood Hits")).toBeInTheDocument();
    expect(screen.getByText("Kesariya")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /save to library/i }));
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith("507f1f77bcf86cd799439099", true);
    });
  });

  it("3. FavouritesPage and RecentPage render liked songs and listening history", async () => {
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([
      {
        _id: "f1",
        title: "Liked Song",
        artist: "Artist L",
        duration: 200,
        uri: "https://cdn.example.com/l.mp4",
        isPlayable: true,
      },
    ]);
    vi.spyOn(libraryApi, "getHistory").mockResolvedValue([
      {
        _id: "h1",
        title: "Recent Song",
        artist: "Artist R",
        duration: 185,
        uri: "https://cdn.example.com/r.mp4",
        isPlayable: true,
      },
    ]);

    renderWithRouter(
      <>
        <FavouritesPage />
        <RecentPage />
      </>
    );

    expect(await screen.findByText("Liked Song")).toBeInTheDocument();
    expect(await screen.findByText("Recent Song")).toBeInTheDocument();
  });
});
