import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ExplorePage } from "../features/explore/ExplorePage";
import { SearchPage } from "../features/search/SearchPage";
import { TopHeader } from "../features/layout/TopHeader";
import { MusicPage } from "../features/music/MusicPage";
import { authApi } from "../api/auth.api";
import { discoveryApi } from "../api/discovery.api";
import { catalogApi } from "../api/catalog.api";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";

function renderPage(ui, initialEntries = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F5 Explore, Search & Music", () => {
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

  it("1. ExplorePage renders curated playlists, quick picks, top charts, and starts playback", async () => {
    vi.spyOn(discoveryApi, "getCuratedPlaylists").mockResolvedValue([
      {
        _id: "pl1",
        slug: "trending-on-ruvibe",
        name: "Trending on RuVibe",
        musics: [
          {
            _id: "t1",
            title: "Chandni",
            artist: "Tara Rao",
            duration: 210,
            uri: "https://cdn.example.com/1.mp4",
            isPlayable: true,
          },
        ],
      },
    ]);
    vi.spyOn(catalogApi, "getCharts").mockResolvedValue({
      musics: [
        {
          _id: "t1",
          title: "Chandni",
          artist: "Tara Rao",
          duration: 210,
          uri: "https://cdn.example.com/1.mp4",
          isPlayable: true,
        },
      ],
      hasMore: false,
    });
    vi.spyOn(catalogApi, "getAlbums").mockResolvedValue([]);
    vi.spyOn(catalogApi, "getTopArtists").mockResolvedValue([]);

    renderPage(<ExplorePage />);

    expect(await screen.findByText("Trending on RuVibe")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Play Chandni" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play Chandni" }));
    expect(usePlayerStore.getState().currentTrack._id).toBe("t1");
  });

  it("2. Unified TopHeader + SearchPage runs debounced search, saves recent searches on submit, filters, paginates, and clears", async () => {
    const searchSpy = vi
      .spyOn(catalogApi, "search")
      .mockResolvedValueOnce({
        musics: [
          {
            _id: "s1",
            title: "Tum Hi Ho",
            artist: "Arijit Singh",
            duration: 262,
            uri: "https://cdn.example.com/tum.mp4",
            isPlayable: true,
          },
        ],
        artists: [{ id: "art1", name: "Arijit Singh" }],
        albums: [{ _id: "alb1", title: "Aashiqui 2", artistName: "Arijit Singh" }],
        playlists: [{ _id: "pl1", slug: "hot-hits-hindi", name: "Hot Hits Hindi", trackCount: 50 }],
        hasMore: true,
      })
      .mockResolvedValueOnce({
        musics: [
          {
            _id: "s2",
            title: "Channa Mereya",
            artist: "Arijit Singh",
            duration: 289,
            uri: "https://cdn.example.com/channa.mp4",
            isPlayable: true,
          },
        ],
        artists: [],
        albums: [],
        playlists: [],
        hasMore: false,
      });

    renderPage(
      <>
        <TopHeader />
        <Routes>
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </>,
      ["/search"]
    );

    // Exactly one search input on SearchPage (no duplicate page-level search bar)
    const inputs = screen.getAllByRole("searchbox");
    expect(inputs).toHaveLength(1);

    fireEvent.change(inputs[0], { target: { value: "Arijit" } });
    fireEvent.submit(inputs[0].closest("form"));

    await waitFor(
      () => {
        expect(searchSpy).toHaveBeenCalledWith("Arijit", { page: 1, limit: 20 }, expect.anything());
      },
      { timeout: 1500 }
    );

    expect(await screen.findByText("Tum Hi Ho")).toBeInTheDocument();
    expect(screen.getByText("Aashiqui 2")).toBeInTheDocument();
    expect(screen.getByText("Hot Hits Hindi")).toBeInTheDocument();

    const recent = JSON.parse(localStorage.getItem("ruvibe-recent-searches") || "[]");
    expect(recent).toContain("Arijit");

    // Pagination: Load more songs
    const loadMoreBtn = screen.getByRole("button", { name: "Load more songs" });
    fireEvent.click(loadMoreBtn);
    expect(await screen.findByText("Channa Mereya")).toBeInTheDocument();

    // Filter chips
    fireEvent.click(screen.getByRole("tab", { name: "Albums" }));
    expect(screen.getByText("Aashiqui 2")).toBeInTheDocument();
    expect(screen.queryByText("Tum Hi Ho")).not.toBeInTheDocument();

    // Clearing navbar search immediately clears results
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(await screen.findByText("Suggested searches")).toBeInTheDocument();
  });

  it("3. MusicPage filters by language and loads more pages", async () => {
    const chartsSpy = vi
      .spyOn(catalogApi, "getCharts")
      .mockResolvedValueOnce({
        musics: [
          { _id: "m1", title: "Song One", artist: "Artist 1", duration: 190, isPlayable: true, uri: "https://cdn.example.com/1.mp4" },
        ],
        hasMore: true,
      })
      .mockResolvedValueOnce({
        musics: [
          { _id: "m2", title: "Song Two", artist: "Artist 2", duration: 200, isPlayable: true, uri: "https://cdn.example.com/2.mp4" },
        ],
        hasMore: false,
      })
      .mockResolvedValueOnce({
        musics: [
          { _id: "m3", title: "Hindi Song", artist: "Artist 3", duration: 210, isPlayable: true, uri: "https://cdn.example.com/3.mp4" },
        ],
        hasMore: false,
      });

    renderPage(<MusicPage />);

    expect(await screen.findByText("Song One")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(await screen.findByText("Song Two")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Hindi" }));
    expect(await screen.findByText("Hindi Song")).toBeInTheDocument();
    expect(chartsSpy).toHaveBeenLastCalledWith(
      { page: 1, limit: 15, language: "Hindi" },
      expect.anything()
    );
  });
});
