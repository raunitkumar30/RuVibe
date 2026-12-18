import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { usePlayerStore } from "../stores/player.store";
import {
  ExpandedProgressBar,
  PlayerProgressBar,
  PlayerTimeDisplay,
} from "../features/player/ProgressBar";
import { ArtistStatsCards } from "../features/artistStudio/ArtistStatsCards";

describe("F16.4 Modularization Unit Tests", () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentTime: 30,
      duration: 120,
    });
  });

  it("1. PlayerProgressBar and PlayerTimeDisplay render isolated progress and dispatch seek event", () => {
    const seekHandler = vi.fn();
    window.addEventListener("ruvibe:seek", seekHandler);

    render(
      <>
        <PlayerProgressBar isLive={false} hasTrack />
        <PlayerTimeDisplay isLive={false} />
      </>
    );

    expect(screen.getByText("0:30 / 2:00")).toBeInTheDocument();
    const slider = screen.getByLabelText("Seek track");
    fireEvent.change(slider, { target: { value: "60" } });
    expect(seekHandler).toHaveBeenCalledTimes(1);
    expect(seekHandler.mock.calls[0][0].detail).toBe(60);

    window.removeEventListener("ruvibe:seek", seekHandler);
  });

  it("2. ExpandedProgressBar renders LIVE STREAM badge for live radio", () => {
    render(<ExpandedProgressBar isLive />);
    expect(screen.getByText("LIVE STREAM")).toBeInTheDocument();
  });

  it("3. ArtistStatsCards renders fallback counts and retry state", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <ArtistStatsCards analytics={null} uploadsCount={4} isError={false} onRetry={onRetry} />
    );
    expect(screen.getByText("4")).toBeInTheDocument();

    rerender(
      <ArtistStatsCards analytics={null} uploadsCount={0} isError onRetry={onRetry} />
    );
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
