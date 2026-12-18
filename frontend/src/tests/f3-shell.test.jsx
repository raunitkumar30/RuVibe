import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "../features/layout/AppShell";
import { useUiStore } from "../stores/ui.store";
import { authApi } from "../api/auth.api";

function SearchEcho() {
  const location = useLocation();
  return <div>Search Route: {location.search}</div>;
}

function renderShell(initialEntries = ["/"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<div>Explore Content</div>} />
            <Route path="/search" element={<SearchEcho />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("F3 Responsive Application Shell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useUiStore.setState({
      isSidebarCollapsed: false,
      isMobileMenuOpen: false,
      isMobileSearchActive: false,
    });
  });

  it("1. Renders Excalidraw navigation items and hides Artist Studio for listeners", async () => {
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "u1",
      username: "Listener",
      role: "user",
    });

    renderShell();
    for (const label of [
      "Explore",
      "Music",
      "Albums",
      "Artists",
      "Podcasts",
      "Radio",
      "Recent",
      "Favourites",
      "Playlists",
    ]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(screen.queryByRole("link", { name: "Artist Studio" })).not.toBeInTheDocument();
  });

  it("2. Shows Artist Studio link when signed in as artist", async () => {
    vi.spyOn(authApi, "getMe").mockResolvedValue({
      _id: "a1",
      username: "ArtistUser",
      role: "artist",
    });

    renderShell();
    expect(await screen.findByRole("link", { name: "Artist Studio" })).toBeInTheDocument();
  });

  it("3. Mobile search button transforms top header into full-width search bar", () => {
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /open search/i }));
    expect(screen.getByPlaceholderText("Search songs, albums, artists...")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close search/i }));
    expect(screen.getByRole("button", { name: /open search/i })).toBeInTheDocument();
  });

  it("4. Tablet sidebar toggle and mobile drawer open/close work via ui store", () => {
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });
    renderShell();

    fireEvent.click(screen.getByRole("button", { name: /collapse sidebar/i }));
    expect(useUiStore.getState().isSidebarCollapsed).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /open navigation menu/i }));
    expect(screen.getByRole("dialog", { name: /mobile navigation/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close navigation menu/i }));
    expect(screen.queryByRole("dialog", { name: /mobile navigation/i })).not.toBeInTheDocument();
  });

  it("5. Submitting desktop search navigates to /search?q=...", () => {
    vi.spyOn(authApi, "getMe").mockRejectedValue({ response: { status: 401 } });
    renderShell();

    const searchInput = screen.getByLabelText("Search songs, albums, artists");
    fireEvent.change(searchInput, { target: { value: "Arijit" } });
    fireEvent.submit(searchInput.closest("form"));

    expect(screen.getByText("Search Route: ?q=Arijit")).toBeInTheDocument();
  });
});
