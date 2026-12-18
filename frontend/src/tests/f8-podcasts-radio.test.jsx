import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { PodcastsPage } from "../features/podcasts/PodcastsPage";
import { RadioPage } from "../features/radio/RadioPage";
import { podcastApi } from "../api/podcast.api";
import { radioApi } from "../api/radio.api";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";

function renderWithQuery(ui) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F8 Podcasts & Live Radio", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    usePlayerStore.setState({
      status: PLAYBACK_STATUS.IDLE,
      currentTrack: null,
      queue: [],
    });
  });

  it("1. PodcastsPage renders episodes and starts podcast playback", async () => {
    vi.spyOn(podcastApi, "searchPodcasts").mockResolvedValue([
      {
        _id: "pod_1",
        title: "Tech Weekly Ep 10",
        artist: "Tech Host",
        duration: 1800,
        uri: "https://cdn.example.com/pod10.mp3",
      },
    ]);

    renderWithQuery(<PodcastsPage />);
    expect(await screen.findByText("Tech Weekly Ep 10")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play Tech Weekly Ep 10" }));
    expect(usePlayerStore.getState().currentTrack.isPodcast).toBe(true);
    expect(usePlayerStore.getState().currentTrack.uri).toBe("https://cdn.example.com/pod10.mp3");
  });

  it("2. RadioPage filters stations and starts live radio playback", async () => {
    const radioSpy = vi
      .spyOn(radioApi, "getStations")
      .mockResolvedValueOnce([
        {
          _id: "rad_1",
          title: "Radio Mirchi Live",
          country: "India",
          uri: "https://stream.example.com/mirchi",
        },
      ])
      .mockResolvedValueOnce([
        {
          _id: "rad_2",
          title: "Lo-Fi 24/7",
          country: "Global",
          uri: "https://stream.example.com/lofi",
        },
      ]);

    renderWithQuery(<RadioPage />);
    expect(await screen.findByText("Radio Mirchi Live")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play Radio Mirchi Live" }));
    expect(usePlayerStore.getState().currentTrack.isLiveRadio).toBe(true);

    fireEvent.click(screen.getByRole("tab", { name: "Lo-Fi" }));
    expect(await screen.findByText("Lo-Fi 24/7")).toBeInTheDocument();
    expect(radioSpy).toHaveBeenLastCalledWith("lofi", 15, expect.anything());
  });
});
