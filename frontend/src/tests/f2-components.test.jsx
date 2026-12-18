import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { MediaCard } from "../components/cards/MediaCard";
import { ArtistCard } from "../components/cards/ArtistCard";
import { QuickPickCard } from "../components/cards/QuickPickCard";
import { TrackRow } from "../components/cards/TrackRow";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorState } from "../components/feedback/ErrorState";

describe("F2 Reusable UI Component Library", () => {
  it("1. Button renders variants and loading state", () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Play</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<Button loading>Saving</Button>);
    expect(screen.getByRole("button", { name: "Saving" })).toBeDisabled();
  });

  it("2. Input supports clear button when value is non-empty", () => {
    const onClear = vi.fn();
    render(<Input value="Arijit" onChange={() => {}} onClear={onClear} />);
    fireEvent.click(screen.getByRole("button", { name: /clear input/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("3. Modal closes on Escape key and close button", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Add to playlist">
        <div>Modal Body</div>
      </Modal>
    );
    expect(screen.getByRole("dialog", { name: "Add to playlist" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /close dialog/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("4. MediaCard, ArtistCard, and QuickPickCard handle clicks and play actions", () => {
    const onOpen = vi.fn();
    const onPlay = vi.fn();
    const onArtist = vi.fn();

    render(
      <>
        <MediaCard
          title="Bollywood Hits"
          subtitle="Curated playlist"
          onClick={onOpen}
          onPlay={onPlay}
        />
        <ArtistCard name="Arijit Singh" onClick={onArtist} />
        <QuickPickCard
          track={{ _id: "1", title: "Tum Hi Ho", artist: "Arijit Singh", isPlayable: true }}
          onPlay={onPlay}
        />
      </>
    );

    fireEvent.click(screen.getByRole("button", { name: "Play Bollywood Hits" }));
    expect(onPlay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getAllByText("Arijit Singh")[0]);
    expect(onArtist).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Tum Hi Ho"));
    expect(onPlay).toHaveBeenCalledTimes(2);
  });

  it("5. TrackRow displays unavailable/preview badges and fires play, like, and more actions", () => {
    const onPlay = vi.fn();
    const onLike = vi.fn();
    const onMore = vi.fn();

    render(
      <>
        <TrackRow
          index={1}
          track={{
            _id: "t1",
            title: "Midnight Drive",
            artist: "Meera Sethi",
            duration: 215,
            isPlayable: true,
          }}
          onPlay={onPlay}
          onToggleLike={onLike}
          onMore={onMore}
        />
        <TrackRow
          index={2}
          track={{
            _id: "t2",
            title: "Legacy Song",
            artist: "Unknown",
            duration: 180,
            isPlayable: false,
          }}
          onPlay={onPlay}
        />
      </>
    );

    expect(screen.getByText("3:35")).toBeInTheDocument();
    expect(screen.getByText("Unavailable")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play Midnight Drive" }));
    expect(onPlay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Like Midnight Drive" }));
    expect(onLike).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "More options for Midnight Drive" }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it("6. EmptyState and ErrorState render action and retry callbacks", () => {
    const onAction = vi.fn();
    const onRetry = vi.fn();
    render(
      <>
        <EmptyState title="No playlists" actionLabel="Create playlist" onAction={onAction} />
        <ErrorState title="Network error" onRetry={onRetry} />
      </>
    );

    fireEvent.click(screen.getByRole("button", { name: "Create playlist" }));
    expect(onAction).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
