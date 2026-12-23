import { test, expect } from "@playwright/test";

const SCREENSHOT_DIR =
  "C:/Users/rauni/.gemini/antigravity/brain/f2111447-29b8-4bba-92da-84afd9699a6f/scratch/search-screenshots";

const SEARCH_FIXTURE_PAGE_1 = {
  musics: [
    {
      _id: "s_arijit_1",
      title: "Tum Hi Ho",
      artist: "Arijit Singh",
      artistId: "art_arijit",
      album: "Aashiqui 2",
      albumId: "alb_aashiqui2",
      coverArt: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
      duration: 262,
      uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      source: "jiosaavn",
      providerTrackId: "js_tum_hi_ho",
      playbackType: "full",
      isPlayable: true,
    },
    {
      _id: "s_jb_1",
      title: "Peaches",
      artist: "Justin Bieber",
      artistId: "art_jb",
      album: "Justice",
      albumId: "alb_justice",
      coverArt: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80",
      duration: 198,
      uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      source: "jiosaavn",
      providerTrackId: "js_peaches",
      playbackType: "full",
      isPlayable: true,
    },
  ],
  artists: [
    {
      id: "art_arijit",
      name: "Arijit Singh",
      avatar: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80",
    },
  ],
  albums: [
    {
      _id: "alb_aashiqui2",
      title: "Aashiqui 2",
      artistName: "Arijit Singh",
      coverArt: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
    },
  ],
  playlists: [
    {
      _id: "pl_hot_hits_hindi",
      slug: "hot-hits-hindi",
      name: "Hot Hits Hindi",
      trackCount: 75,
      coverArt: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&q=80",
    },
  ],
  hasMore: true,
};

const SEARCH_FIXTURE_PAGE_2 = {
  musics: [
    {
      _id: "s_saiyaara_2",
      title: "Saiyaara",
      artist: "Mohit Chauhan",
      artistId: "art_mohit",
      album: "Ek Tha Tiger",
      albumId: "alb_ett",
      coverArt: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&q=80",
      duration: 245,
      uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      source: "jiosaavn",
      providerTrackId: "js_saiyaara",
      playbackType: "full",
      isPlayable: true,
    },
  ],
  artists: [],
  albums: [],
  playlists: [],
  hasMore: false,
};

async function setupApiMocks(page) {
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;

    if (path === "/api/auth/me") {
      return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
    }
    if (path === "/api/music/search") {
      const p = Number(url.searchParams.get("page") || "1");
      return route.fulfill({
        status: 200,
        json: p >= 2 ? SEARCH_FIXTURE_PAGE_2 : SEARCH_FIXTURE_PAGE_1,
      });
    }
    if (path === "/api/discovery/curated") {
      return route.fulfill({ status: 200, json: { playlists: SEARCH_FIXTURE_PAGE_1.playlists } });
    }
    if (path === "/api/music") {
      return route.fulfill({ status: 200, json: { musics: SEARCH_FIXTURE_PAGE_1.musics, hasMore: false } });
    }
    if (path === "/api/music/top-artists") {
      return route.fulfill({ status: 200, json: { artists: SEARCH_FIXTURE_PAGE_1.artists } });
    }
    if (path === "/api/music/albums") {
      return route.fulfill({ status: 200, json: { albums: SEARCH_FIXTURE_PAGE_1.albums } });
    }
    if (path === "/api/playlists/my" || path === "/api/library") {
      return route.fulfill({ status: 200, json: { playlists: [], savedPlaylists: [], followedArtists: [] } });
    }
    return route.fulfill({ status: 200, json: {} });
  });
}

test.describe("Unified Live Search & Playlist Login Redirect", () => {
  test("Live dropdown, SearchPage filters + pagination, clear, and theme screenshots", async ({
    page,
  }, testInfo) => {
    await setupApiMocks(page);
    const projectName = testInfo.project.name;
    const isMobile = projectName.startsWith("mobile");

    await page.goto("/");

    // Open search input (mobile transforms full navbar; desktop/tablet shows navbar search)
    if (isMobile) {
      await page.getByRole("button", { name: "Open search" }).click();
    }
    const searchInput = page.getByRole("searchbox");
    await expect(searchInput).toBeVisible();
    await searchInput.focus();
    await expect(page.getByRole("listbox")).toBeVisible();

    // Type query -> live dropdown shows categorized results
    await searchInput.fill("Arijit");
    await expect(page.getByText("Top result")).toBeVisible({ timeout: 5000 });
    await expect(page.getByText("Hot Hits Hindi")).toBeVisible();

    // Light theme dropdown screenshot
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/${projectName}-dropdown-light.png`,
    });

    // Press Enter -> navigates to /search?q=Arijit with single search bar on desktop/tablet
    await searchInput.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=Arijit/);
    await expect(page.getByRole("heading", { name: 'Results for "Arijit"' })).toBeVisible();
    if (!isMobile) {
      await expect(page.getByRole("searchbox")).toHaveCount(1);
    }

    // Light theme SearchPage screenshot
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/${projectName}-search-light.png`,
    });

    // Pagination: Load more songs
    await page.getByRole("button", { name: "Load more songs" }).click();
    await expect(page.getByText("Saiyaara")).toBeVisible();

    // Filter chips
    await page.getByRole("tab", { name: "Albums" }).click();
    await expect(page.getByText("Aashiqui 2")).toBeVisible();
    await page.getByRole("tab", { name: "All" }).click();

    // Switch to Dark theme and capture SearchPage + dropdown screenshots
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark");
    });
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/${projectName}-search-dark.png`,
    });

    if (isMobile) {
      await page.getByRole("button", { name: "Open search" }).click();
    }
    await page.getByRole("searchbox").focus();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/${projectName}-dropdown-dark.png`,
    });

    // Clear search -> immediately resets results
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByRole("heading", { name: "Search", exact: true })).toBeVisible();

    // Unauthenticated New Playlist -> redirects to /login with notice
    await page.goto("/playlists");
    await page.getByRole("button", { name: "New playlist" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("Sign in required to create a playlist.")).toBeVisible();
  });
});
