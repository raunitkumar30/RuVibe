import { test, expect } from "@playwright/test";

const SCREENSHOT_DIR =
  "C:/Users/rauni/.gemini/antigravity/brain/f2111447-29b8-4bba-92da-84afd9699a6f/scratch/e2e-screenshots";

const MOCK_TRACK_1 = {
  _id: "507f1f77bcf86cd799439011",
  title: "Chandni",
  artist: "Tara Rao",
  artistId: "art_1",
  album: "Ganga",
  albumId: "alb_1",
  coverArt: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
  duration: 210,
  uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  source: "jiosaavn",
  providerTrackId: "js_1",
  playbackType: "full",
  isPlayable: true,
};

const MOCK_TRACK_2 = {
  _id: "507f1f77bcf86cd799439012",
  title: "Monsoon Drive",
  artist: "Kabir Sen",
  artistId: "art_2",
  album: "Pahaad",
  albumId: "alb_2",
  coverArt: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&q=80",
  duration: 195,
  uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  source: "jiosaavn",
  providerTrackId: "js_2",
  playbackType: "full",
  isPlayable: true,
};

async function installApiMocks(page, { failCharts = false, initialAuth = true } = {}) {
  let isAuthed = initialAuth;
  let userRole = "artist";
  const playlists = [
    { _id: "507f1f77bcf86cd799439051", name: "Road Trip", description: "My mix", musics: [MOCK_TRACK_1] },
  ];
  const liked = [MOCK_TRACK_1];
  const uploads = [
    { ...MOCK_TRACK_1, _id: "507f1f77bcf86cd799439081", title: "Original Indie", isUploaded: true },
  ];

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = req.method();

    if (path === "/auth/me") {
      if (!isAuthed) return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
      return route.fulfill({
        status: 200,
        json: {
          user: {
            _id: "507f1f77bcf86cd799439001",
            username: "Raunak",
            email: "raunak@example.com",
            role: userRole,
            preferences: { languages: ["Hindi"], genres: ["Bollywood"], moods: ["Chill"] },
          },
        },
      });
    }
    if (path === "/auth/login" && method === "POST") {
      isAuthed = true;
      return route.fulfill({
        status: 200,
        json: {
          user: { _id: "507f1f77bcf86cd799439001", username: "Raunak", role: userRole },
        },
      });
    }
    if (path === "/auth/logout" && method === "POST") {
      isAuthed = false;
      return route.fulfill({ status: 200, json: { message: "Logged out" } });
    }
    if (path === "/playlists/discover") {
      return route.fulfill({
        status: 200,
        json: {
          playlists: [
            {
              _id: "507f1f77bcf86cd799439099",
              slug: "trending-on-ruvibe",
              name: "Trending on RuVibe",
              isSystem: true,
              musics: [MOCK_TRACK_1, MOCK_TRACK_2],
            },
          ],
        },
      });
    }
    if (path.startsWith("/playlists/discover/")) {
      return route.fulfill({
        status: 200,
        json: {
          playlist: {
            _id: "507f1f77bcf86cd799439099",
            slug: "trending-on-ruvibe",
            name: "Trending on RuVibe",
            isSystem: true,
            musics: [MOCK_TRACK_1, MOCK_TRACK_2],
          },
        },
      });
    }
    if (path === "/playlists/library") {
      return route.fulfill({ status: 200, json: { savedPlaylists: [], followedArtists: [] } });
    }
    if (path === "/playlists/library/follow-artist" && method === "POST") {
      return route.fulfill({ status: 200, json: { isFollowed: true } });
    }
    if (path === "/playlists/ai-mixes") {
      return route.fulfill({ status: 200, json: { playlists: [] } });
    }
    if (path === "/playlists/ai-generate" && method === "POST") {
      return route.fulfill({
        status: 201,
        json: { playlist: { _id: "ai_1", name: "Chill Mix" }, tracks: [MOCK_TRACK_1] },
      });
    }
    if (path === "/playlists" && method === "GET") {
      return route.fulfill({ status: 200, json: { playlists } });
    }
    if (path === "/playlists" && method === "POST") {
      const body = req.postDataJSON();
      const created = { _id: "507f1f77bcf86cd799439052", name: body.name, description: body.description || "", musics: [] };
      playlists.push(created);
      return route.fulfill({ status: 201, json: { playlist: created } });
    }
    if (path.startsWith("/playlists/") && method === "GET") {
      const id = path.split("/").pop();
      const found = playlists.find((p) => p._id === id) || playlists[0];
      return route.fulfill({ status: 200, json: { playlist: { ...found, user: "507f1f77bcf86cd799439001" } } });
    }
    if (path.startsWith("/playlists/") && method === "PATCH") {
      const body = req.postDataJSON();
      playlists[0] = { ...playlists[0], ...body };
      return route.fulfill({ status: 200, json: { playlist: playlists[0] } });
    }
    if (path.startsWith("/playlists/") && method === "DELETE") {
      return route.fulfill({ status: 200, json: { message: "Deleted" } });
    }
    if (path === "/music") {
      if (failCharts) return route.fulfill({ status: 503, json: { message: "Catalog temporarily unavailable" } });
      return route.fulfill({ status: 200, json: { musics: [MOCK_TRACK_1, MOCK_TRACK_2], hasMore: false } });
    }
    if (path === "/music/search") {
      return route.fulfill({ status: 200, json: { musics: [MOCK_TRACK_1], artists: [{ _id: "art_1", name: "Tara Rao" }] } });
    }
    if (path.startsWith("/music/playback/")) {
      return route.fulfill({ status: 200, json: { track: MOCK_TRACK_1 } });
    }
    if (path.endsWith("/play") || path.endsWith("/skip")) {
      return route.fulfill({ status: 200, json: { recorded: true } });
    }
    if (path === "/music/mixes") {
      return route.fulfill({ status: 200, json: { mixes: [] } });
    }
    if (path === "/music/albums") {
      return route.fulfill({ status: 200, json: { albums: [{ _id: "alb_1", title: "Ganga", artistName: "Tara Rao", musics: [MOCK_TRACK_1] }] } });
    }
    if (path.startsWith("/music/albums/")) {
      return route.fulfill({ status: 200, json: { album: { _id: "alb_1", title: "Ganga", artistName: "Tara Rao", musics: [MOCK_TRACK_1] } } });
    }
    if (path === "/music/top-artists") {
      return route.fulfill({ status: 200, json: { artists: [{ _id: "art_1", name: "Tara Rao" }] } });
    }
    if (path === "/music/liked") {
      return route.fulfill({ status: 200, json: { likedSongs: liked } });
    }
    if (path === "/music/history") {
      return route.fulfill({ status: 200, json: { history: [MOCK_TRACK_2] } });
    }
    if (path.endsWith("/like")) {
      return route.fulfill({ status: 200, json: { isLiked: true } });
    }
    if (path === "/music/podcasts") {
      return route.fulfill({
        status: 200,
        json: { episodes: [{ _id: "pod_1", title: "Design Cast Ep 1", artist: "Host", duration: 900, uri: MOCK_TRACK_1.uri }] },
      });
    }
    if (path === "/music/radio-stations") {
      return route.fulfill({
        status: 200,
        json: { stations: [{ _id: "rad_1", title: "RuVibe FM", country: "India", uri: MOCK_TRACK_1.uri }] },
      });
    }
    if (path === "/music/analytics") {
      return route.fulfill({ status: 200, json: { totalTracks: 1, totalPlays: 12, totalLikes: 4 } });
    }
    if (path === "/music/my-uploads") {
      return route.fulfill({ status: 200, json: { musics: uploads } });
    }
    if (path === "/music/create-album" && method === "POST") {
      return route.fulfill({ status: 201, json: { album: { _id: "alb_new", title: "Studio Album" } } });
    }
    return route.fulfill({ status: 200, json: {} });
  });
}

test.describe("RuVibe Full E2E & Responsive Audit", () => {
  test("1. Layout integrity & screenshot check on Explore across viewport", async ({ page }, testInfo) => {
    await installApiMocks(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Explore", exact: true })).toBeVisible();
    await expect(page.getByText("Trending on RuVibe")).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

    await page.screenshot({
      path: `${SCREENSHOT_DIR}/explore-${testInfo.project.name}.png`,
      fullPage: false,
    });
  });

  test("2. Core user journeys (Auth, Search, Playback, Queue/Shuffle/Repeat, Playlists, Likes/History, Albums/Artists, Podcasts/Radio, AI Curator, Artist Studio, Error Recovery)", async ({
    page,
  }, testInfo) => {
    // Only run the full 10-flow script once on desktop-1220x760 and mobile-390x844 to keep runtime fast
    test.skip(
      !["desktop-1220x760", "mobile-390x844"].includes(testInfo.project.name),
      "Full journey runs on desktop-1220x760 and mobile-390x844"
    );

    // A. Auth & session restoration
    await installApiMocks(page, { initialAuth: false });
    await page.goto("/login");
    await page.getByLabel("Email").fill("raunak@example.com");
    await page.getByLabel("Password").fill("secret123");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Explore", exact: true })).toBeVisible();

    // B. Search & playback + Queue / Shuffle / Repeat
    await page.goto("/search?q=Chandni");
    await expect(page.getByRole("button", { name: "Play Chandni" })).toBeVisible();
    await page.getByRole("button", { name: "Play Chandni" }).click();
    await expect(page.getByLabel("Music player").getByText("Chandni")).toBeVisible();

    if (testInfo.project.name === "desktop-1220x760") {
      await page.getByRole("button", { name: "Shuffle" }).click();
      await page.getByRole("button", { name: "Repeat" }).click();
      await page.getByRole("button", { name: /toggle queue/i }).click();
      await expect(page.getByRole("complementary", { name: /playback queue/i })).toBeVisible();
      await page.getByRole("button", { name: /close queue/i }).click();
    }

    // C. Playlists (create, edit, delete with confirmation)
    await page.goto("/playlists");
    await page.getByRole("button", { name: /new playlist/i }).click();
    await page.getByLabel("Name").fill("E2E Mix");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("dialog", { name: "Delete playlist" })).toBeVisible();
    await page.getByRole("button", { name: "Delete playlist" }).click();

    // D. Likes & History
    await page.goto("/favourites");
    await expect(page.getByRole("heading", { name: "Favourites" })).toBeVisible();
    await page.goto("/recent");
    await expect(page.getByText("Monsoon Drive")).toBeVisible();

    // E. Albums & Artists
    await page.goto("/albums");
    await expect(page.locator("main").getByText("Ganga")).toBeVisible();
    await page.goto("/artists");
    await expect(page.locator("main").getByText("Tara Rao")).toBeVisible();

    // F. Podcasts & Radio
    await page.goto("/podcasts");
    await expect(page.getByText("Design Cast Ep 1")).toBeVisible();
    await page.goto("/radio");
    await expect(page.getByText("RuVibe FM")).toBeVisible();

    // G. AI Curator
    await page.goto("/curator");
    await page.getByRole("button", { name: /generate mix/i }).click();
    await expect(page.locator("main").getByText("Chandni")).toBeVisible();

    // H. Artist Studio
    await page.goto("/studio");
    await expect(page.getByText("Original Indie")).toBeVisible();

    // I. Network failure & ErrorState recovery
    await page.unroute("**/api/**");
    await installApiMocks(page, { failCharts: true });
    await page.goto("/music");
    await expect(page.getByText(/could not load music catalog/i)).toBeVisible();
  });

  test("3. F14.1 Parity states & screenshots across 3 core layouts (Settings, Profile Menu, Album Menu, Auth Prompt)", async ({
    page,
  }, testInfo) => {
    test.skip(
      !["mobile-390x844", "tablet-1024x768", "desktop-1220x760"].includes(testInfo.project.name),
      "Capture F14.1 parity screenshots on Desktop, Tablet, and Mobile"
    );

    // 1. Settings & Profile dropdown (authenticated)
    await installApiMocks(page, { initialAuth: true });
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/f14-settings-${testInfo.project.name}.png`,
    });

    await page.getByRole("button", { name: "Profile menu" }).click();
    await expect(page.getByRole("menu", { name: "Account options" })).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/f14-profile-menu-${testInfo.project.name}.png`,
    });
    await page.keyboard.press("Escape");

    // 2. Album Context Menu
    await page.goto("/albums");
    await page.getByRole("button", { name: "Options for Ganga" }).click({ force: true });
    await expect(page.getByRole("dialog", { name: "Ganga" })).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/f14-album-menu-${testInfo.project.name}.png`,
    });
    await page.keyboard.press("Escape");

    // 3. Guest Sign-in Required modal on Like
    await page.unroute("**/api/**");
    await installApiMocks(page, { initialAuth: false });
    await page.goto("/");
    await page.getByRole("button", { name: "Like Chandni" }).click();
    await expect(page.getByRole("dialog", { name: "Sign in required" })).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/f14-auth-prompt-${testInfo.project.name}.png`,
    });
  });

  test("4. F15 Light & Dark Theme toggle, persistence, and screenshots across Desktop, Tablet, and Mobile", async ({
    page,
  }, testInfo) => {
    test.skip(
      !["mobile-390x844", "tablet-1024x768", "desktop-1220x760"].includes(testInfo.project.name),
      "Capture Light & Dark screenshots on Desktop, Tablet, and Mobile"
    );

    await installApiMocks(page, { initialAuth: true });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Explore", exact: true })).toBeVisible();

    // Light screenshot
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.screenshot({
      path: `${SCREENSHOT_DIR}/theme-light-${testInfo.project.name}.png`,
    });

    // Toggle to Dark
    if (testInfo.project.name === "mobile-390x844") {
      await page.getByRole("button", { name: /open navigation menu/i }).click();
      await page
        .getByRole("dialog", { name: "Mobile navigation" })
        .getByRole("button", { name: /switch to dark theme/i })
        .click();
      await page.getByRole("button", { name: /close navigation menu/i }).click();
    } else {
      await page.getByRole("button", { name: /switch to dark theme/i }).click();
    }

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe("rgb(16, 16, 16)");

    await page.screenshot({
      path: `${SCREENSHOT_DIR}/theme-dark-${testInfo.project.name}.png`,
    });

    // Verify persistence across reload without flash
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("5. Shell scrolling keeps Navbar, Sidebar, Sticky Explore Header, and Player stationary in Light and Dark themes", async ({
    page,
  }, testInfo) => {
    test.skip(
      !["desktop-1220x760", "mobile-390x844"].includes(testInfo.project.name),
      "Verify shell scroll locking on Desktop and Mobile"
    );

    await installApiMocks(page, { initialAuth: true });
    // Provide enough charts to make <main> scrollable
    await page.route("**/api/music*", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/music")) {
        const many = Array.from({ length: 18 }, (_, i) => ({
          ...MOCK_TRACK_1,
          _id: `507f1f77bcf86cd7994391${String(i).padStart(2, "0")}`,
          title: `Scroll Track ${i + 1}`,
        }));
        return route.fulfill({ status: 200, json: { musics: many, hasMore: false } });
      }
      return route.continue();
    });

    await page.goto("/");
    await expect(page.getByText("Scroll Track 18")).toBeVisible();

    for (const theme of ["light", "dark"]) {
      if (theme === "dark") {
        if (testInfo.project.name === "mobile-390x844") {
          await page.getByRole("button", { name: /open navigation menu/i }).click();
          await page
            .getByRole("dialog", { name: "Mobile navigation" })
            .getByRole("button", { name: /switch to dark theme/i })
            .click();
          await page.getByRole("button", { name: /close navigation menu/i }).click();
        } else {
          await page.getByRole("button", { name: /switch to dark theme/i }).click();
        }
        await expect
          .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
          .toBe("rgb(16, 16, 16)");
      }

      const main = page.locator("#main-content");
      await main.evaluate((el) => {
        el.scrollTop = 400;
      });

      const rects = await page.evaluate(() => {
        const header = document.querySelector("header").getBoundingClientRect();
        const sidebar = document.querySelector('aside[aria-label="Primary navigation"]')?.getBoundingClientRect();
        const sticky = document.querySelector('[data-testid="explore-sticky-header"]').getBoundingClientRect();
        const stickyBg = getComputedStyle(document.querySelector('[data-testid="explore-sticky-header"]')).backgroundColor;
        const player = document.querySelector('footer[aria-label="Music player"]').getBoundingClientRect();
        const mainEl = document.getElementById("main-content");
        return {
          winScrollY: window.scrollY,
          mainScrollTop: mainEl.scrollTop,
          headerTop: Math.round(header.top),
          sidebarTop: sidebar && sidebar.height > 0 ? Math.round(sidebar.top) : null,
          stickyTop: Math.round(sticky.top),
          stickyBg,
          playerBottom: Math.round(player.bottom),
          viewportHeight: window.innerHeight,
        };
      });

      expect(rects.winScrollY).toBe(0);
      expect(rects.mainScrollTop).toBeGreaterThan(200);
      expect(rects.headerTop).toBe(0);
      if (rects.sidebarTop !== null) {
        expect(rects.sidebarTop).toBe(72);
      }
      expect(rects.stickyTop).toBe(72);
      expect(rects.stickyBg).toBe(theme === "light" ? "rgb(255, 255, 255)" : "rgb(16, 16, 16)");
      expect(rects.playerBottom).toBe(rects.viewportHeight);
    }
  });
});
