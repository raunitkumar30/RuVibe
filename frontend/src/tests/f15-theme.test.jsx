import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { SettingsPage } from "../features/account/SettingsPage";
import { useTheme } from "../hooks/useTheme";
import { THEME_STORAGE_KEY, useThemeStore } from "../stores/useThemeStore";
import { usePlayerStore } from "../stores/player.store";
import { PLAYBACK_STATUS } from "../constants/playbackStatus";
import { authApi } from "../api/auth.api";

function ThemeHarness() {
  useTheme();
  return <ThemeToggle />;
}

function renderWithQuery(ui) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F15 Light & Dark Theme Support", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    useThemeStore.getState().setPreference("light");
  });

  it("1. Defaults to light theme and toggles to dark without resetting player state", () => {
    usePlayerStore.setState({
      status: PLAYBACK_STATUS.PLAYING,
      currentTrack: { _id: "t1", title: "Chandni" },
      queue: [{ _id: "t1", title: "Chandni" }],
    });

    renderWithQuery(<ThemeHarness />);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: /switch to dark theme/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(usePlayerStore.getState().currentTrack._id).toBe("t1");
    expect(usePlayerStore.getState().status).toBe(PLAYBACK_STATUS.PLAYING);
  });

  it("2. SettingsPage Appearance section switches Light, Dark, and System", async () => {
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      role: "user",
      preferences: {},
    });

    renderWithQuery(<SettingsPage />);
    expect(await screen.findByRole("heading", { name: "Appearance" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    fireEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("system");
  });

  it("3. System theme preference responds to OS prefers-color-scheme changes", () => {
    let listener = null;
    let matches = false;

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches,
        media: query,
        addEventListener: (_ev, cb) => {
          listener = cb;
        },
        removeEventListener: vi.fn(),
      })),
    });

    renderWithQuery(<ThemeHarness />);
    act(() => {
      useThemeStore.getState().setPreference("system");
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    matches = true;
    act(() => {
      listener?.({ matches: true });
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
