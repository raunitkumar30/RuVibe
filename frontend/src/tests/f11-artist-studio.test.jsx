import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { ArtistStudioPage } from "../features/artistStudio/ArtistStudioPage";
import { artistApi } from "../api/artist.api";

function renderStudio() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ArtistStudioPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F11 Artist Studio", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("1. Displays real analytics and supports uploading and deleting a track", async () => {
    vi.spyOn(artistApi, "getAnalytics").mockResolvedValue({
      totalTracks: 1,
      totalPlays: 42,
      totalLikes: 9,
    });
    vi.spyOn(artistApi, "getMyUploads").mockResolvedValue([
      {
        _id: "up_1",
        title: "Original Song",
        artistName: "Indie Artist",
        duration: 180,
        isUploaded: true,
        uri: "https://ik.imagekit.io/song.mp3",
      },
    ]);
    const uploadSpy = vi.spyOn(artistApi, "uploadTrack").mockResolvedValue({ _id: "up_2" });
    const deleteSpy = vi.spyOn(artistApi, "deleteTrack").mockResolvedValue({ message: "Deleted" });

    renderStudio();

    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(await screen.findByText("Original Song")).toBeInTheDocument();

    const file = new File(["audio"], "track.mp3", { type: "audio/mpeg" });
    fireEvent.change(screen.getByLabelText("Track title"), { target: { value: "New Single" } });
    fireEvent.change(screen.getByLabelText("Genre"), { target: { value: "Indie" } });
    fireEvent.change(screen.getByLabelText(/audio file/i), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: /upload track/i }));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole("button", { name: "Delete Original Song" }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith("up_1");
    });
  });

  it("2. Creates an album via New album modal", async () => {
    vi.spyOn(artistApi, "getAnalytics").mockResolvedValue({
      totalTracks: 0,
      totalPlays: 0,
      totalLikes: 0,
    });
    vi.spyOn(artistApi, "getMyUploads").mockResolvedValue([]);
    const albumSpy = vi.spyOn(artistApi, "createAlbum").mockResolvedValue({ _id: "alb_new" });

    renderStudio();
    fireEvent.click(screen.getByRole("button", { name: /new album/i }));
    fireEvent.change(screen.getByLabelText("Album title"), {
      target: { value: "Acoustic Sessions" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create album" }));

    await waitFor(() => {
      expect(albumSpy).toHaveBeenCalledWith({
        title: "Acoustic Sessions",
        musics: [],
      });
    });
  });
});
