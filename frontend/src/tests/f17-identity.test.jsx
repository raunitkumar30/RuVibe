import { expect, it, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authApi } from "../api/auth.api";
import { apiClient } from "../api/client";
import { useMe } from "../hooks/useAuth";
import { resolvePlayableTrack } from "../features/player/playbackResolver";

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
