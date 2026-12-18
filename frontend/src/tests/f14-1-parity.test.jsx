import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { SettingsPage } from "../features/account/SettingsPage";
import { PreferencesQuestionnaireModal } from "../components/shared/PreferencesQuestionnaireModal";
import { AlbumContextMenu } from "../components/shared/AlbumContextMenu";
import { PlaylistContextMenu } from "../components/shared/PlaylistContextMenu";
import { AuthPromptModal } from "../components/shared/AuthPromptModal";
import { PlaybackErrorPopup } from "../components/shared/PlaybackErrorPopup";
import { TopHeader } from "../features/layout/TopHeader";
import { OnboardingModal } from "../components/shared/OnboardingModal";
import { SortFilterBar } from "../components/ui/SortFilterBar";
import { authApi } from "../api/auth.api";
import { usePlayerStore } from "../stores/player.store";
import { useAuthSessionStore } from "../stores/authSession.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";

function renderWithProviders(ui) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F14.1 Feature Completion & UI Parity", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    usePlayerStore.setState({
      status: PLAYBACK_STATUS.IDLE,
      currentTrack: null,
      queue: [],
      playbackRate: 1,
      volume: 0.85,
      isMuted: false,
      errorMessage: "",
    });
    useAuthSessionStore.setState({ authModalOpen: false });
  });

  it("1. SettingsPage updates real playbackRate and mute settings", async () => {
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      role: "user",
      preferences: { languages: ["Hindi"], genres: [], moods: [] },
    });

    renderWithProviders(<SettingsPage />);
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "1.25x" }));
    expect(usePlayerStore.getState().playbackRate).toBe(1.25);

    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(usePlayerStore.getState().isMuted).toBe(true);
  });

  it("2. PreferencesQuestionnaireModal walks through 3 steps and saves preferences", async () => {
    const prefsSpy = vi
      .spyOn(authApi, "updatePreferences")
      .mockResolvedValue({ user: { _id: "u1" } });
    const onClose = vi.fn();

    renderWithProviders(
      <PreferencesQuestionnaireModal open onClose={onClose} initialPreferences={{}} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Hindi" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    fireEvent.click(screen.getByRole("button", { name: "Pop" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    fireEvent.click(screen.getByRole("button", { name: "Chill" }));
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));

    await waitFor(() => {
      expect(prefsSpy).toHaveBeenCalledWith({
        languages: ["Hindi"],
        genres: ["Pop"],
        moods: ["Chill"],
      });
    });
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("3. AlbumContextMenu and PlaylistContextMenu play tracks and close cleanly", () => {
    const onCloseAlbum = vi.fn();
    const onClosePl = vi.fn();
    const track = {
      _id: "t1",
      title: "Track A",
      artist: "Artist A",
      uri: "https://cdn.example.com/a.mp4",
      isPlayable: true,
    };

    renderWithProviders(
      <>
        <AlbumContextMenu
          album={{ _id: "alb_1", title: "Album A", musics: [track] }}
          onClose={onCloseAlbum}
        />
        <PlaylistContextMenu
          playlist={{ _id: "pl_1", name: "Playlist A", musics: [track] }}
          onClose={onClosePl}
        />
      </>
    );

    fireEvent.click(screen.getByRole("button", { name: "Play album" }));
    expect(usePlayerStore.getState().currentTrack._id).toBe("t1");
    expect(onCloseAlbum).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Play playlist" }));
    expect(onClosePl).toHaveBeenCalled();
  });

  it("4. SortFilterBar triggers filter and sort changes", () => {
    const onFilter = vi.fn();
    const onSort = vi.fn();

    renderWithProviders(
      <SortFilterBar
        activeFilter="all"
        onFilterChange={onFilter}
        filters={[
          { label: "All", value: "all" },
          { label: "Uploaded", value: "upload" },
        ]}
        activeSort="default"
        onSortChange={onSort}
        sortOptions={[
          { label: "Default", value: "default" },
          { label: "Title (A–Z)", value: "alpha" },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("tab", { name: "Uploaded" }));
    expect(onFilter).toHaveBeenCalledWith("upload");

    fireEvent.change(screen.getByLabelText("Sort by"), { target: { value: "alpha" } });
    expect(onSort).toHaveBeenCalledWith("alpha");
  });

  it("5. AuthPromptModal and PlaybackErrorPopup handle dismiss, skip, and retry", () => {
    renderWithProviders(
      <>
        <AuthPromptModal />
        <PlaybackErrorPopup />
      </>
    );

    act(() => {
      useAuthSessionStore.getState().openAuthModal("login");
      usePlayerStore.setState({
        status: PLAYBACK_STATUS.ERROR,
        errorMessage: "Stream expired",
        currentTrack: { _id: "t1", title: "T1", isPlayable: true },
        queue: [
          { _id: "t1", title: "T1", isPlayable: true },
          { _id: "t2", title: "T2", isPlayable: true },
        ],
        currentIndex: 0,
      });
    });

    expect(screen.getByRole("dialog", { name: "Sign in required" })).toBeInTheDocument();
    expect(screen.getByRole("alertdialog", { name: "Playback error" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(usePlayerStore.getState().currentTrack._id).toBe("t2");

    fireEvent.click(screen.getByRole("button", { name: "Keep listening" }));
    expect(useAuthSessionStore.getState().authModalOpen).toBe(false);
  });

  it("6. TopHeader profile dropdown and first-time OnboardingModal work", async () => {
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u_new",
      username: "NewUser",
      email: "new@example.com",
      role: "user",
      preferences: { languages: [], genres: [], moods: [] },
    });

    renderWithProviders(
      <>
        <TopHeader />
        <OnboardingModal />
      </>
    );

    expect(
      await screen.findByRole("dialog", { name: "Personalize your RuVibe" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(localStorage.getItem("ruvibe-onboarding-dismissed-u_new")).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "Profile menu" }));
    expect(screen.getByRole("menu", { name: "Account options" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Settings" })).toBeInTheDocument();
  });
});
