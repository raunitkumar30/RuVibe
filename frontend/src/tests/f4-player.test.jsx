import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS, REPEAT_MODE } from "../constants/playbackStatus";
import { playbackApi } from "../api/playback.api";
import { AudioEngine } from "../features/player/AudioEngine";
import { PlayerBar } from "../features/player/PlayerBar";

const TRACK_1 = {
  _id: "507f1f77bcf86cd799439011",
  title: "Track One",
  artist: "Artist One",
  duration: 210,
  uri: "https://temp.example.com/1.mp4",
  source: "jiosaavn",
  playbackType: "full",
  isPlayable: true,
};

const TRACK_2 = {
  _id: "507f1f77bcf86cd799439012",
  title: "Track Two",
  artist: "Artist Two",
  duration: 185,
  uri: "https://temp.example.com/2.mp4",
  source: "jiosaavn",
  playbackType: "full",
  isPlayable: true,
};

const TRACK_3 = {
  _id: "507f1f77bcf86cd799439013",
  title: "Track Three",
  artist: "Artist Three",
  duration: 200,
  source: "jiosaavn",
  playbackType: "full",
  isPlayable: true,
};

function renderPlayer() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AudioEngine />
      <PlayerBar />
    </QueryClientProvider>
  );
}

describe("F4 Audio Engine, Player, Queue & Playback Integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    usePlayerStore.setState({
      status: PLAYBACK_STATUS.IDLE,
      currentTrack: null,
      resolvedUri: "",
      queue: [],
      currentIndex: -1,
      currentTime: 0,
      duration: 0,
      consecutiveErrors: 0,
      errorMessage: "",
      activeRequestId: 0,
      isQueueOpen: false,
      isExpandedOpen: false,
      isShuffle: false,
      repeatMode: REPEAT_MODE.OFF,
    });
  });

  it("1. Persists stable track references to localStorage without temporary stream URIs", () => {
    usePlayerStore.getState().playTrack(TRACK_1, [TRACK_1, TRACK_2]);
    const saved = JSON.parse(localStorage.getItem("ruvibe-player-state") || "{}");
    expect(saved.state.currentTrack._id).toBe(TRACK_1._id);
    expect(saved.state.currentTrack.uri).toBeUndefined();
    expect(saved.state.queue[0].uri).toBeUndefined();
  });

  it("2. Queue reordering, removal, and clearing preserve current track index", () => {
    usePlayerStore.getState().playTrack(TRACK_1, [TRACK_1, TRACK_2, TRACK_3]);
    usePlayerStore.getState().reorderQueue(0, 2);
    expect(usePlayerStore.getState().queue.map((t) => t._id)).toEqual([
      TRACK_2._id,
      TRACK_3._id,
      TRACK_1._id,
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(2);

    usePlayerStore.getState().removeFromQueue(0);
    expect(usePlayerStore.getState().queue).toHaveLength(2);
    expect(usePlayerStore.getState().currentIndex).toBe(1);

    usePlayerStore.getState().clearQueue();
    expect(usePlayerStore.getState().queue).toHaveLength(1);
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("3. Bounded error recovery stops after 3 consecutive playback failures", () => {
    usePlayerStore.getState().playTrack(TRACK_1, [TRACK_1, TRACK_2, TRACK_3]);
    expect(usePlayerStore.getState().playNext("playback_failed")._id).toBe(TRACK_2._id);
    expect(usePlayerStore.getState().playNext("playback_failed")._id).toBe(TRACK_3._id);

    const third = usePlayerStore.getState().playNext("playback_failed");
    expect(third).toBeNull();
    expect(usePlayerStore.getState().status).toBe(PLAYBACK_STATUS.ERROR);
    expect(usePlayerStore.getState().errorMessage).toMatch(/multiple tracks failed/i);
  });

  it("4. Rapid track switching cancels previous resolvePlayback request and ignores stale results", async () => {
    let resolveFirst;
    const signals = [];
    vi.spyOn(playbackApi, "recordPlay").mockResolvedValue({});
    const resolveSpy = vi
      .spyOn(playbackApi, "resolvePlayback")
      .mockImplementation((id, signal) => {
        signals.push(signal);
        if (id === TRACK_1._id) {
          return new Promise((r) => {
            resolveFirst = r;
          });
        }
        return Promise.resolve({
          ...TRACK_2,
          uri: "https://fresh.example.com/2.mp4",
        });
      });

    renderPlayer();

    act(() => {
      usePlayerStore.getState().playTrack(TRACK_1, [TRACK_1, TRACK_2]);
    });
    act(() => {
      usePlayerStore.getState().playTrack(TRACK_2, [TRACK_1, TRACK_2]);
    });

    await waitFor(() => {
      expect(usePlayerStore.getState().resolvedUri).toBe("https://fresh.example.com/2.mp4");
    });
    expect(signals[0].aborted).toBe(true);
    expect(resolveSpy).toHaveBeenCalledTimes(2);

    // Even if stale first promise resolves late, it must not overwrite Track 2
    resolveFirst?.({ ...TRACK_1, uri: "https://stale.example.com/1.mp4" });
    await Promise.resolve();
    expect(usePlayerStore.getState().currentTrack._id).toBe(TRACK_2._id);
    expect(usePlayerStore.getState().resolvedUri).toBe("https://fresh.example.com/2.mp4");
  });

  it("5. PlayerBar records intentional user_skip and opens QueueDrawer", async () => {
    vi.spyOn(playbackApi, "resolvePlayback").mockResolvedValue({
      ...TRACK_1,
      uri: "https://fresh.example.com/1.mp4",
    });
    vi.spyOn(playbackApi, "recordPlay").mockResolvedValue({});
    const skipSpy = vi.spyOn(playbackApi, "recordSkip").mockResolvedValue({});

    renderPlayer();
    act(() => {
      usePlayerStore.getState().playTrack(TRACK_1, [TRACK_1, TRACK_2]);
    });

    await waitFor(() => {
      expect(screen.getByText("Track One")).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole("button", { name: /toggle queue/i })[0]);
    expect(screen.getByRole("complementary", { name: /playback queue/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /next track/i }));
    expect(skipSpy).toHaveBeenCalledWith(TRACK_1._id, "user_skip");
  });

  it("6. Live radio tracks display LIVE indicator instead of song duration seeker", () => {
    renderPlayer();
    act(() => {
      usePlayerStore.setState({
        currentTrack: {
          _id: "radio_1",
          title: "Lo-Fi Radio",
          artist: "Live Station",
          uri: "https://stream.example.com/radio",
          isLiveRadio: true,
          isPlayable: true,
        },
        status: PLAYBACK_STATUS.PLAYING,
        resolvedUri: "https://stream.example.com/radio",
      });
    });

    expect(screen.getByText("LIVE")).toBeInTheDocument();
    expect(screen.queryByLabelText("Seek track")).not.toBeInTheDocument();
  });
});
