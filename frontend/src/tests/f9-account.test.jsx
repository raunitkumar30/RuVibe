import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AccountPage } from "../features/account/AccountPage";
import { authApi } from "../api/auth.api";

function renderAccount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AccountPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F9 Account, Profile & Preferences", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Raunak",
      email: "raunak@example.com",
      role: "user",
      preferences: { languages: ["Hindi"], genres: ["Pop"], moods: ["Chill"] },
    });
  });

  it("1. Updates profile username and saves music preferences", async () => {
    const profileSpy = vi
      .spyOn(authApi, "updateProfile")
      .mockResolvedValue({ user: { _id: "u1", username: "RaunakUpdated", role: "user" } });
    const prefsSpy = vi
      .spyOn(authApi, "updatePreferences")
      .mockResolvedValue({ user: { _id: "u1", username: "Raunak", role: "user" } });

    renderAccount();
    expect(await screen.findByText("raunak@example.com")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Display name"), {
      target: { value: "RaunakUpdated" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    await waitFor(() => {
      expect(profileSpy).toHaveBeenCalledWith({ username: "RaunakUpdated" });
    });

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    fireEvent.click(screen.getByRole("button", { name: /save preferences/i }));

    await waitFor(() => {
      expect(prefsSpy).toHaveBeenCalledWith({
        languages: ["Hindi", "English"],
        genres: ["Pop"],
        moods: ["Chill"],
      });
    });
  });

  it("2. Switches listener account to artist role", async () => {
    const artistSpy = vi
      .spyOn(authApi, "becomeArtist")
      .mockResolvedValue({ user: { _id: "u1", username: "Raunak", role: "artist" } });

    renderAccount();
    expect(await screen.findByRole("button", { name: /switch to artist/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /switch to artist/i }));
    await waitFor(() => {
      expect(artistSpy).toHaveBeenCalledTimes(1);
    });
  });
});
