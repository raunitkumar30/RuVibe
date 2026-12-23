import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CoverCollage } from "../components/ui/CoverCollage";
import { PlaylistDetailPage } from "../features/playlists/PlaylistDetailPage";
import { ArtistsPage } from "../features/artists/ArtistsPage";
import { catalogApi } from "../api/catalog.api";
import { discoveryApi } from "../api/discovery.api";
import { authApi } from "../api/auth.api";
import { libraryApi } from "../api/library.api";

function renderWithRouter(ui, initialEntry = "/playlists/desi-hits") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/playlists/:id" element={ui} />
          <Route path="/artists" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F18 Manual Curated Playlists Frontend", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([]);
  });

  it("1. CoverCollage renders 2x2 collage when 4 unique artwork images are provided", () => {
    render(
      <CoverCollage
        images={[
          "https://img.example.com/1.jpg",
          "https://img.example.com/2.jpg",
          "https://img.example.com/3.jpg",
          "https://img.example.com/4.jpg",
        ]}
        alt="Desi Hits"
      />
    );
    expect(screen.getByAltText("Desi Hits 1")).toBeInTheDocument();
    expect(screen.getByAltText("Desi Hits 4")).toBeInTheDocument();
  });

  it("2. PlaylistDetailPage shows Unavailable badge in original order and disables Play/Shuffle when no tracks are playable", async () => {
    vi.spyOn(discoveryApi, "getCuratedPlaylistBySlug").mockResolvedValue({
      _id: "pl_1",
      name: "Desi Hits",
      slug: "desi-hits",
      isSystem: true,
      source: "manual",
      musics: [
        {
          _id: "m1",
          title: "Unmatched Song",
          artist: "Artist A",
          source: "manual",
          playbackType: "unavailable",
          isPlayable: false,
          duration: 0,
        },
      ],
    });

    renderWithRouter(<PlaylistDetailPage />);

    expect(await screen.findByRole("heading", { name: "Desi Hits" })).toBeInTheDocument();
    expect(screen.getByText("Unmatched Song")).toBeInTheDocument();
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /play all/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /shuffle/i })).toBeDisabled();
  });

  it("3. PlaylistDetailPage enables Play all and Shuffle when playable tracks exist", async () => {
    vi.spyOn(discoveryApi, "getCuratedPlaylistBySlug").mockResolvedValue({
      _id: "pl_1",
      name: "Desi Hits",
      slug: "desi-hits",
      isSystem: true,
      source: "manual",
      musics: [
        {
          _id: "m1",
          title: "Unmatched Song",
          artist: "Artist A",
          source: "manual",
          playbackType: "unavailable",
          isPlayable: false,
        },
        {
          _id: "m2",
          title: "Playable Hit",
          artist: "Artist B",
          source: "jiosaavn",
          providerTrackId: "js_hit_1",
          playbackType: "full",
          isPlayable: true,
          duration: 200,
        },
      ],
    });

    renderWithRouter(<PlaylistDetailPage />);

    const playAll = await screen.findByRole("button", { name: /play all/i });
    const shuffleBtn = screen.getByRole("button", { name: /shuffle/i });
    expect(playAll).toBeEnabled();
    expect(shuffleBtn).toBeEnabled();
    fireEvent.click(shuffleBtn);
  });

  it("4. ArtistsPage renders artist.avatar when image and coverArt are not present", async () => {
    vi.spyOn(catalogApi, "getTopArtists").mockResolvedValue([
      {
        id: "art_1",
        name: "Arijit Singh",
        avatar: "https://cdn.example.com/arijit-500x500.jpg",
      },
    ]);

    renderWithRouter(<ArtistsPage />, "/artists");

    const img = await screen.findByAltText("Arijit Singh");
    expect(img).toHaveAttribute("src", "https://cdn.example.com/arijit-500x500.jpg");
  });
});
