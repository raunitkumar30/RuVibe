import { expect, it, vi, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { apiClient } from "../api/client";
import { useMe } from "../hooks/useAuth";
import { resolvePlayableTrack } from "../features/player/playbackResolver";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";
import { TrackRow } from "../components/cards/TrackRow";

afterEach(() => vi.restoreAllMocks());

function Session() {
  const { data, isPending } = useMe();
  return <span>{isPending ? "loading" : data ? "user" : "guest"}</span>;
}

it("shares a single guest session request across simultaneous and late mounts", async () => {
  const me = vi.spyOn(authApi, "getMe").mockRejectedValue({response:{status:401}});
  const client = new QueryClient();
  const ui = (late) => <QueryClientProvider client={client}>
    <Session /><Session />{late && <Session />}
  </QueryClientProvider>;
  const { rerender } = render(ui(false));
  expect(await screen.findAllByText("guest")).toHaveLength(2);
  rerender(ui(true));
  expect(screen.getAllByText("guest")).toHaveLength(3);
  expect(me).toHaveBeenCalledTimes(1);
});

it("preserves the full album row key across the frontend API boundary", async () => {
  const id = "album_song_A_b-";
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data:{track:{_id:id, providerTrackId:"A_b-", uri:"https://example.org/audio",isPlayable:true}},
  });
  const result = await resolvePlayableTrack({_id:id});
  expect(get.mock.calls[0][0]).toBe("/music/playback/" + id);
  expect(result.track.providerTrackId).toBe("A_b-");
});

it("togglePlayPause resolves and loads persisted track when status is idle or resolvedUri is empty", () => {
  usePlayerStore.setState({
    currentTrack: { _id: "t1", title: "Persisted Song", artist: "Artist", isPlayable: true },
    resolvedUri: "",
    status: PLAYBACK_STATUS.IDLE,
    activeRequestId: 2,
  });

  usePlayerStore.getState().togglePlayPause();

  const next = usePlayerStore.getState();
  expect(next.status).toBe(PLAYBACK_STATUS.LOADING);
  expect(next.activeRequestId).toBe(3);
});

it("clicking the cover image inside TrackRow triggers onPlay", () => {
  const onPlay = vi.fn();
  const track = { _id: "t2", title: "Cover Song", artist: "Artist", duration: 180, isPlayable: true };
  render(<TrackRow track={track} index={1} onPlay={onPlay} />);

  fireEvent.click(screen.getByAltText("Cover Song"));
  expect(onPlay).toHaveBeenCalledTimes(1);
  expect(onPlay).toHaveBeenCalledWith(track);
});
