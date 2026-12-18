import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { CuratorPage } from "../features/curator/CuratorPage";
import { authApi } from "../api/auth.api";
import { curatorApi } from "../api/curator.api";
import { libraryApi } from "../api/library.api";

function renderCurator() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CuratorPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F10 AI Music Curator", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      role: "user",
      preferences: { moods: ["Chill"], genres: ["Bollywood"], languages: ["Hindi"] },
    });
    vi.spyOn(libraryApi, "getLikedSongs").mockResolvedValue([]);
    vi.spyOn(curatorApi, "getSavedAiMixes").mockResolvedValue([
      { _id: "mix_1", name: "Saved Chill Mix", musics: [] },
    ]);
  });

  it("1. Generates AI playlist from selected mood/genre and displays saved mixes", async () => {
    const genSpy = vi.spyOn(curatorApi, "generatePlaylist").mockResolvedValue({
      playlist: { _id: "mix_2", name: "Evening Workout" },
      tracks: [
        {
          _id: "t1",
          title: "Energy Track",
          artist: "Artist A",
          duration: 210,
          uri: "https://cdn.example.com/e.mp4",
          isPlayable: true,
        },
      ],
    });

    renderCurator();
    expect(await screen.findByText("Saved Chill Mix")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Workout" }));
    fireEvent.change(screen.getByLabelText("Mix name"), {
      target: { value: "Evening Workout" },
    });
    fireEvent.click(screen.getByRole("button", { name: /generate mix/i }));

    await waitFor(() => {
      expect(genSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          mood: "Workout",
          name: "Evening Workout",
          saveToLibrary: true,
        })
      );
    });

    expect(await screen.findByText("Energy Track")).toBeInTheDocument();
  });
});
