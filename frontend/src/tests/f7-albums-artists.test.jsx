import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AlbumsPage } from "../features/albums/AlbumsPage";
import { AlbumDetailPage } from "../features/albums/AlbumDetailPage";
import { ArtistsPage } from "../features/artists/ArtistsPage";
import { ArtistDetailPage } from "../features/artists/ArtistDetailPage";
import { authApi } from "../api/auth.api";
import { catalogApi } from "../api/catalog.api";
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

describe("F7 Albums & Artists", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      role: "user",
    });
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([]);
    vi.spyOn(libraryApi, "getLibrary").mockResolvedValue({
      savedPlaylists: [],
      followedArtists: [],
    });
  });

  it("1. AlbumsPage lists albums and navigates to AlbumDetailPage", async () => {
    vi.spyOn(catalogApi, "getAlbums").mockResolvedValue([
      { _id: "alb_1", title: "Ganga", artistName: "Meera Sethi", musics: [] },
    ]);
    vi.spyOn(catalogApi, "getAlbumById").mockResolvedValue({
      _id: "alb_1",
      title: "Ganga",
      artistName: "Meera Sethi",
      musics: [
        {
          _id: "t1",
          title: "River Song",
          artist: "Meera Sethi",
          duration: 210,
          uri: "https://cdn.example.com/r.mp4",
          isPlayable: true,
        },
      ],
    });

    renderWithRouter(
      <Routes>
        <Route path="/albums" element={<AlbumsPage />} />
        <Route path="/albums/:id" element={<AlbumDetailPage />} />
      </Routes>,
      ["/albums"]
    );

    expect(await screen.findByText("Ganga")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Ganga"));
    expect(await screen.findByText("River Song")).toBeInTheDocument();
  });

  it("2. ArtistsPage and ArtistDetailPage support artist lookup and follow toggle", async () => {
    vi.spyOn(catalogApi, "getTopArtists").mockResolvedValue([
      { _id: "art_1", name: "Arijit Singh" },
    ]);
    vi.spyOn(catalogApi, "getAlbums").mockResolvedValue([]);
    vi.spyOn(catalogApi, "search").mockResolvedValue({
      musics: [
        {
          _id: "t2",
          title: "Tum Hi Ho",
          artist: "Arijit Singh",
          duration: 262,
          uri: "https://cdn.example.com/tum.mp4",
          isPlayable: true,
        },
      ],
    });
    const followSpy = vi
      .spyOn(libraryApi, "toggleFollowArtist")
      .mockResolvedValue({ isFollowed: true });

    renderWithRouter(
      <Routes>
        <Route path="/artists" element={<ArtistsPage />} />
        <Route path="/artists/:id" element={<ArtistDetailPage />} />
      </Routes>,
      ["/artists"]
    );

    expect(await screen.findByText("Arijit Singh")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Arijit Singh"));

    expect(await screen.findByText("Tum Hi Ho")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /follow/i }));
    await waitFor(() => {
      expect(followSpy).toHaveBeenCalledWith("Arijit Singh", true);
    });
  });
});
