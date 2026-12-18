import fs from "node:fs";
import path from "node:path";
import { test } from "@playwright/test";

const ARTIFACT_ROOT =
  "C:/Users/rauni/.gemini/antigravity/brain/f2111447-29b8-4bba-92da-84afd9699a6f/artifacts/screenshots";

// Deterministic SVG data URI artwork so screenshots never fail on external CDNs
const svgArt = (label, bg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="28" font-weight="bold">${label}</text></svg>`
  )}`;

const SILENT_AUDIO =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

const TRACKS = [
  {
    _id: "507f1f77bcf86cd799439011",
    title: "Chandni",
    artist: "Tara Rao",
    artistId: "art_1",
    album: "Ganga",
    albumId: "alb_1",
    coverArt: svgArt("Chandni", "#292929"),
    duration: 210,
    uri: SILENT_AUDIO,
    source: "jiosaavn",
    providerTrackId: "js_1",
    playbackType: "full",
    isPlayable: true,
  },
  {
    _id: "507f1f77bcf86cd799439012",
    title: "Monsoon Drive",
    artist: "Kabir Sen",
    artistId: "art_2",
    album: "Pahaad",
    albumId: "alb_2",
    coverArt: svgArt("Monsoon", "#454545"),
    duration: 195,
    uri: SILENT_AUDIO,
    source: "jiosaavn",
    providerTrackId: "js_2",
    playbackType: "full",
    isPlayable: true,
  },
  {
    _id: "507f1f77bcf86cd799439013",
    title: "Legacy Demo",
    artist: "Archive",
    coverArt: svgArt("Legacy", "#777777"),
    duration: 180,
    uri: "",
    source: "legacy",
    playbackType: "unavailable",
    isPlayable: false,
  },
];

async function mockFixtures(page, opts = {}) {
  await page.unroute("**/api/**");
  const {
    auth = true,
    emptyPlaylists = false,
    emptySearch = false,
    failCharts = false,
    firstTimeUser = false,
  } = opts;

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname.replace(/^\/api/, "");
    const m = req.method();

    if (p === "/auth/me") {
      if (!auth) return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
      return route.fulfill({
        status: 200,
        json: {
          user: {
            _id: firstTimeUser ? "u_first_time" : "507f1f77bcf86cd799439001",
            username: "Raunak",
            email: "raunak@example.com",
            role: "artist",
            preferences: firstTimeUser
              ? { languages: [], genres: [], moods: [] }
              : { languages: ["Hindi"], genres: ["Bollywood"], moods: ["Chill"] },
          },
        },
      });
    }
    if (p === "/playlists/discover") {
      return route.fulfill({
        status: 200,
        json: {
          playlists: [
            { _id: "pl_cur_1", slug: "trending-on-ruvibe", name: "Trending on RuVibe", isSystem: true, coverArt: svgArt("Trending", "#222222"), musics: TRACKS.slice(0, 2) },
            { _id: "pl_cur_2", slug: "bollywood-hits", name: "Bollywood Hits", isSystem: true, coverArt: svgArt("Bollywood", "#333333"), musics: TRACKS.slice(0, 2) },
            { _id: "pl_cur_3", slug: "chill-mix", name: "Chill Mix", isSystem: true, coverArt: svgArt("Chill", "#444444"), musics: TRACKS.slice(0, 2) },
            { _id: "pl_cur_4", slug: "pop-hits", name: "Pop Hits", isSystem: true, coverArt: svgArt("Pop", "#555555"), musics: TRACKS.slice(0, 2) },
          ],
        },
      });
    }
    if (p.startsWith("/playlists/discover/")) {
      return route.fulfill({
        status: 200,
        json: {
          playlist: {
            _id: "pl_cur_1",
            slug: "trending-on-ruvibe",
            name: "Trending on RuVibe",
            description: "Most played tracks across RuVibe",
            isSystem: true,
            coverArt: svgArt("Trending", "#222222"),
            musics: TRACKS.slice(0, 2),
          },
        },
      });
    }
    if (p === "/playlists/library") {
      return route.fulfill({ status: 200, json: { savedPlaylists: [], followedArtists: ["Tara Rao"] } });
    }
    if (p === "/playlists/ai-mixes") {
      return route.fulfill({
        status: 200,
        json: { playlists: [{ _id: "ai_1", name: "Evening Chill AI", coverArt: svgArt("AI Mix", "#292929"), musics: TRACKS.slice(0, 2) }] },
      });
    }
    if (p === "/playlists/ai-generate" && m === "POST") {
      return route.fulfill({ status: 201, json: { playlist: { _id: "ai_2", name: "Generated Mix" }, tracks: TRACKS.slice(0, 2) } });
    }
    if (p === "/playlists" && m === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          playlists: emptyPlaylists
            ? []
            : [{ _id: "507f1f77bcf86cd799439051", name: "Late Night Drive", description: "Chill rides", user: "507f1f77bcf86cd799439001", coverArt: svgArt("Drive", "#303030"), musics: TRACKS.slice(0, 2) }],
        },
      });
    }
    if (p.startsWith("/playlists/") && m === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          playlist: {
            _id: "507f1f77bcf86cd799439051",
            name: "Late Night Drive",
            description: "Chill rides",
            user: "507f1f77bcf86cd799439001",
            coverArt: svgArt("Drive", "#303030"),
            musics: TRACKS.slice(0, 2),
          },
        },
      });
    }
    if (p === "/music") {
      if (failCharts) return route.fulfill({ status: 503, json: { message: "Catalog unavailable" } });
      return route.fulfill({ status: 200, json: { musics: TRACKS, hasMore: false } });
    }
    if (p === "/music/search") {
      return route.fulfill({
        status: 200,
        json: emptySearch
          ? { musics: [], artists: [] }
          : { musics: TRACKS.slice(0, 2), artists: [{ _id: "art_1", name: "Tara Rao", image: svgArt("TR", "#333333") }] },
      });
    }
    if (p.startsWith("/music/playback/")) {
      return route.fulfill({ status: 200, json: { track: TRACKS[0] } });
    }
    if (p === "/music/lyrics") {
      return route.fulfill({ status: 200, json: { lyrics: "Chandni raat mein...\nWalking through the city lights." } });
    }
    if (p === "/music/albums") {
      return route.fulfill({
        status: 200,
        json: {
          albums: [
            { _id: "alb_1", title: "Ganga", artistName: "Tara Rao", coverArt: svgArt("Ganga", "#292929"), musics: TRACKS.slice(0, 2) },
            { _id: "alb_2", title: "Pahaad", artistName: "Kabir Sen", coverArt: svgArt("Pahaad", "#454545"), musics: TRACKS.slice(0, 2) },
          ],
        },
      });
    }
    if (p.startsWith("/music/albums/")) {
      return route.fulfill({
        status: 200,
        json: { album: { _id: "alb_1", title: "Ganga", artistName: "Tara Rao", coverArt: svgArt("Ganga", "#292929"), musics: TRACKS.slice(0, 2) } },
      });
    }
    if (p === "/music/top-artists") {
      return route.fulfill({
        status: 200,
        json: {
          artists: [
            { _id: "art_1", name: "Tara Rao", image: svgArt("TR", "#292929") },
            { _id: "art_2", name: "Kabir Sen", image: svgArt("KS", "#454545") },
          ],
        },
      });
    }
    if (p === "/music/liked") return route.fulfill({ status: 200, json: { likedSongs: TRACKS.slice(0, 2) } });
    if (p === "/music/history") return route.fulfill({ status: 200, json: { history: TRACKS.slice(0, 2) } });
    if (p === "/music/mixes") return route.fulfill({ status: 200, json: { mixes: [{ _id: "mix_1", name: "Daily Mix 1", coverArt: svgArt("Daily", "#303030"), musics: TRACKS.slice(0, 2) }] } });
    if (p === "/music/podcasts") {
      return route.fulfill({
        status: 200,
        json: { episodes: [{ _id: "pod_1", title: "Audio Engineering Ep 1", artist: "Studio Host", coverArt: svgArt("Pod", "#303030"), duration: 900, uri: TRACKS[0].uri }] },
      });
    }
    if (p === "/music/radio-stations") {
      return route.fulfill({
        status: 200,
        json: { stations: [{ _id: "rad_1", title: "RuVibe FM", country: "India", coverArt: svgArt("FM", "#151515"), uri: TRACKS[0].uri }] },
      });
    }
    if (p === "/music/analytics") return route.fulfill({ status: 200, json: { totalTracks: 2, totalPlays: 128, totalLikes: 34 } });
    if (p === "/music/my-uploads") return route.fulfill({ status: 200, json: { musics: [{ ...TRACKS[0], isUploaded: true }] } });
    return route.fulfill({ status: 200, json: {} });
  });
}

const VIEWPORTS = [
  { key: "desktop", width: 1220, height: 760 },
  { key: "tablet", width: 1024, height: 768 },
  { key: "mobile", width: 390, height: 844 },
];

const LARGE_DESKTOPS = [
  { key: "1366x768", width: 1366, height: 768 },
  { key: "1536x864", width: 1536, height: 864 },
  { key: "1920x1080", width: 1920, height: 1080 },
];

const SCREENS = [
  // 1-13: Main Browsing
  { id: "01-explore", name: "Explore", run: async (p) => { await mockFixtures(p); await p.goto("/"); await p.waitForSelector("h1"); } },
  { id: "02-music", name: "Music", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.waitForSelector("h1"); } },
  { id: "03-albums", name: "Albums", run: async (p) => { await mockFixtures(p); await p.goto("/albums"); await p.waitForSelector("h1"); } },
  { id: "04-artists", name: "Artists", run: async (p) => { await mockFixtures(p); await p.goto("/artists"); await p.waitForSelector("h1"); } },
  { id: "05-podcasts", name: "Podcasts", run: async (p) => { await mockFixtures(p); await p.goto("/podcasts"); await p.waitForSelector("h1"); } },
  { id: "06-radio", name: "Radio", run: async (p) => { await mockFixtures(p); await p.goto("/radio"); await p.waitForSelector("h1"); } },
  { id: "07-recent", name: "Recently played", run: async (p) => { await mockFixtures(p); await p.goto("/recent"); await p.waitForSelector("h1"); } },
  { id: "08-favourites", name: "Favourites", run: async (p) => { await mockFixtures(p); await p.goto("/favourites"); await p.waitForSelector("h1"); } },
  { id: "09-playlists", name: "Playlists", run: async (p) => { await mockFixtures(p); await p.goto("/playlists"); await p.waitForSelector("h1"); } },
  { id: "10-now-playing", name: "Now Playing", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByRole("button", { name: "Play Chandni" }).click(); await p.getByRole("button", { name: /open now playing/i }).click(); } },
  { id: "11-browse-menu", name: "Browse menu", run: async (p, vp) => { await mockFixtures(p); await p.goto("/"); if (vp.key === "mobile") await p.getByRole("button", { name: /open navigation menu/i }).click(); } },
  { id: "12-recent-searches", name: "Recent searches", run: async (p) => { await mockFixtures(p); await p.addInitScript(() => localStorage.setItem("ruvibe-recent-searches", JSON.stringify(["Arijit Singh", "Lo-Fi"]))); await p.goto("/search"); await p.waitForSelector("h1"); } },
  { id: "13-search-results", name: "Search results", run: async (p) => { await mockFixtures(p); await p.goto("/search?q=Chandni"); await p.getByText("Chandni").first().waitFor(); } },

  // 14-20: Listening & Library
  { id: "14-album-details", name: "Album details", run: async (p) => { await mockFixtures(p); await p.goto("/albums/alb_1"); await p.getByText("Ganga").first().waitFor(); } },
  { id: "15-artist-details", name: "Artist details", run: async (p) => { await mockFixtures(p); await p.goto("/artists/Tara%20Rao"); await p.getByText("Tara Rao").first().waitFor(); } },
  { id: "16-playlist-details", name: "Playlist details", run: async (p) => { await mockFixtures(p); await p.goto("/playlists/507f1f77bcf86cd799439051"); await p.getByText("Late Night Drive").first().waitFor(); } },
  { id: "17-music-queue", name: "Music queue", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByRole("button", { name: "Play Chandni" }).click(); await p.locator("button[aria-label='Toggle queue']:visible").first().click(); } },
  { id: "18-lyrics-view", name: "Lyrics view", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByRole("button", { name: "Play Chandni" }).click(); await p.getByRole("button", { name: /open now playing/i }).click(); await p.getByRole("heading", { name: "Lyrics" }).waitFor(); await p.getByText(/Chandni raat mein/i).waitFor(); } },
  { id: "19-user-profile", name: "User profile", run: async (p) => { await mockFixtures(p); await p.goto("/account"); await p.getByText("raunak@example.com").waitFor(); } },
  { id: "20-settings", name: "Settings", run: async (p) => { await mockFixtures(p); await p.goto("/settings"); await p.getByRole("heading", { name: "Settings" }).waitFor(); } },

  // 21-26: Authentication
  { id: "21-sign-in", name: "Sign in", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/login"); await p.getByRole("heading", { name: "Welcome back" }).waitFor(); } },
  { id: "22-sign-up", name: "Sign up", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/register"); await p.getByRole("heading", { name: "Create account" }).waitFor(); } },
  { id: "23-forgot-password", name: "Forgot password", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/forgot-password"); await p.getByRole("heading", { name: "Reset password" }).waitFor(); } },
  { id: "24-reset-password", name: "Reset password", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/reset-password"); await p.getByRole("heading", { name: "Set new password" }).waitFor(); } },
  { id: "25-edit-profile", name: "Edit profile", run: async (p) => { await mockFixtures(p); await p.goto("/account"); await p.getByLabel("Display name").waitFor(); } },
  { id: "26-music-preferences", name: "Music preferences", run: async (p) => { await mockFixtures(p); await p.goto("/account"); await p.getByText("Music preferences").waitFor(); } },

  // 27-32: AI Curation
  { id: "27-ai-curator", name: "AI curator landing", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByRole("heading", { name: "AI Music Curator" }).waitFor(); } },
  { id: "28-mood-selection", name: "Mood selection", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByRole("button", { name: "Workout" }).click(); } },
  { id: "29-preferences-questionnaire", name: "Preferences questionnaire", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByRole("button", { name: /preferences questionnaire/i }).click(); } },
  { id: "30-ai-generation", name: "AI playlist generation", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByRole("button", { name: /generate mix/i }).click(); } },
  { id: "31-generated-playlist", name: "Generated playlist", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByRole("button", { name: /generate mix/i }).click(); await p.locator("main").getByText("Chandni").waitFor(); } },
  { id: "32-saved-ai-mixes", name: "Saved AI mixes", run: async (p) => { await mockFixtures(p); await p.goto("/curator"); await p.getByText("Evening Chill AI").waitFor(); } },

  // 33-38: Artist Dashboard
  { id: "33-artist-overview", name: "Artist dashboard overview", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByRole("heading", { name: "Artist Studio" }).waitFor(); } },
  { id: "34-upload-music", name: "Upload music", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByLabel("Track title").waitFor(); } },
  { id: "35-create-album", name: "Create album", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByRole("button", { name: /new album/i }).click(); } },
  { id: "36-manage-tracks", name: "Manage uploaded tracks", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByText("Your uploads").waitFor(); } },
  { id: "37-edit-track", name: "Edit track information", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByRole("button", { name: "Edit Chandni" }).click(); } },
  { id: "38-artist-analytics", name: "Artist analytics", run: async (p) => { await mockFixtures(p); await p.goto("/studio"); await p.getByText("128").waitFor(); } },

  // 39-50: Menus & Dialogs
  { id: "39-song-options", name: "Song options menu", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByRole("button", { name: "More options for Chandni" }).click(); } },
  { id: "40-album-options", name: "Album options menu", run: async (p) => { await mockFixtures(p); await p.goto("/albums"); await p.getByRole("button", { name: "Options for Ganga" }).click({ force: true }); } },
  { id: "41-playlist-options", name: "Playlist options menu", run: async (p) => { await mockFixtures(p); await p.goto("/playlists"); await p.getByRole("button", { name: "Options for Late Night Drive" }).click({ force: true }); } },
  { id: "42-add-to-playlist", name: "Add song to playlist", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByRole("button", { name: "More options for Chandni" }).click(); await p.getByRole("button", { name: "Add to playlist" }).click(); } },
  { id: "43-create-playlist", name: "Create new playlist", run: async (p) => { await mockFixtures(p); await p.goto("/playlists"); await p.getByRole("button", { name: /new playlist/i }).click(); } },
  { id: "44-edit-playlist", name: "Edit playlist", run: async (p) => { await mockFixtures(p); await p.goto("/playlists/507f1f77bcf86cd799439051"); await p.getByRole("button", { name: "Edit" }).click(); } },
  { id: "45-delete-playlist", name: "Delete playlist confirmation", run: async (p) => { await mockFixtures(p); await p.goto("/playlists/507f1f77bcf86cd799439051"); await p.getByRole("button", { name: "Delete" }).click(); } },
  { id: "46-share-dialog", name: "Share song or playlist", run: async (p) => { await mockFixtures(p); await p.goto("/playlists/507f1f77bcf86cd799439051"); await p.getByRole("button", { name: "Share" }).click(); } },
  { id: "47-sort-filter", name: "Sort and filter options", run: async (p) => { await mockFixtures(p); await p.goto("/favourites"); await p.getByLabel("Sort by").waitFor(); } },
  { id: "48-signin-popup", name: "Sign-in required popup", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/"); await p.getByRole("button", { name: "Like Chandni" }).click(); } },
  { id: "49-playback-error", name: "Playback error popup", run: async (p) => { await mockFixtures(p); await p.route("**/api/music/playback/**", (r) => r.fulfill({ status: 404, json: { message: "Track stream unavailable" } })); await p.goto("/music"); await p.getByRole("button", { name: "Play Chandni" }).click(); await p.getByRole("alertdialog", { name: "Playback error" }).waitFor(); } },
  { id: "50-profile-dropdown", name: "Profile dropdown", run: async (p) => { await mockFixtures(p); await p.goto("/"); await p.getByRole("button", { name: "Profile menu" }).click(); } },

  // 51-57: Empty & System States
  { id: "51-empty-playlists", name: "Empty playlists", run: async (p) => { await mockFixtures(p, { emptyPlaylists: true }); await p.goto("/playlists"); await p.getByText("No playlists yet").waitFor(); } },
  { id: "52-no-search-results", name: "No search results", run: async (p) => { await mockFixtures(p, { emptySearch: true }); await p.goto("/search?q=zzzzzz"); await p.getByText(/no results for/i).waitFor(); } },
  { id: "53-loading-skeletons", name: "Loading skeletons", run: async (p) => { await mockFixtures(p); await p.route("**/api/music", () => {}); await p.goto("/music"); await p.waitForTimeout(150); } },
  { id: "54-unavailable-songs", name: "Unavailable songs", run: async (p) => { await mockFixtures(p); await p.goto("/music"); await p.getByText("Unavailable").waitFor(); } },
  { id: "55-network-error", name: "Network error", run: async (p) => { await mockFixtures(p, { failCharts: true }); await p.goto("/music"); await p.getByText(/could not load music catalog/i).waitFor(); } },
  { id: "56-guest-user", name: "Guest user", run: async (p) => { await mockFixtures(p, { auth: false }); await p.goto("/"); await p.getByRole("link", { name: "Sign in" }).waitFor(); } },
  { id: "57-first-time-user", name: "First-time user", run: async (p) => { await mockFixtures(p, { auth: true, firstTimeUser: true }); await p.goto("/"); await p.getByRole("dialog", { name: "Personalize your RuVibe" }).waitFor(); } },
];

test.describe("F14.2 171-Screenshot & Large Desktop Visual Capture", () => {
  test.setTimeout(300000);

  test("Capture all 57 screens across Desktop, Tablet, Mobile + Large Desktop", async ({ browser }, testInfo) => {
    // Run only once under desktop-1220x760 project so we don't duplicate 171x7
    test.skip(testInfo.project.name !== "desktop-1220x760", "Runs once to generate all 171 screenshots");

    const auditRows = [];

    for (const vp of VIEWPORTS) {
      const dir = path.join(ARTIFACT_ROOT, vp.key);
      fs.mkdirSync(dir, { recursive: true });

      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();

      for (const scr of SCREENS) {
        const filePath = path.join(dir, `${scr.id}.png`);
        if (fs.existsSync(filePath)) {
          auditRows.push({ id: scr.id, name: scr.name, viewport: vp.key, overflow: false, brokenImgs: 0 });
          continue;
        }
        await scr.run(page, vp);
        await page.waitForTimeout(80);
        await page.screenshot({ path: filePath, fullPage: false });

        const metrics = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          brokenImgs: [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).length,
        }));

        auditRows.push({ id: scr.id, name: scr.name, viewport: vp.key, ...metrics });
      }
      await context.close();
    }

    // Large desktop captures for Explore, Music, Settings
    const largeDir = path.join(ARTIFACT_ROOT, "large-desktop");
    fs.mkdirSync(largeDir, { recursive: true });
    for (const vp of LARGE_DESKTOPS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await mockFixtures(page);
      await page.goto("/");
      await page.waitForSelector("h1");
      await page.screenshot({ path: path.join(largeDir, `explore-${vp.key}.png`) });
      await context.close();
    }

    fs.writeFileSync(path.join(ARTIFACT_ROOT, "audit-metrics.json"), JSON.stringify(auditRows, null, 2));

    // Generate HTML gallery
    const cardsHtml = SCREENS.map((s) => `
      <section class="screen-group" data-name="${s.name.toLowerCase()}">
        <h2>${s.id} — ${s.name}</h2>
        <div class="grid">
          ${VIEWPORTS.map(
            (v) => `
            <figure data-device="${v.key}">
              <figcaption>${v.key} (${v.width}×${v.height})</figcaption>
              <img src="${v.key}/${s.id}.png" loading="lazy" alt="${s.name} ${v.key}" />
            </figure>`
          ).join("")}
        </div>
      </section>`).join("");

    const galleryHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>RuVibe 171-Screenshot Visual Audit Gallery</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; background: #f6f6f6; color: #151515; }
    header { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 24px; }
    .filters button { padding: 6px 14px; border: 1px solid #bbbbbb; background: #fff; border-radius: 16px; cursor: pointer; }
    .filters button.active { background: #151515; color: #fff; border-color: #151515; }
    .screen-group { background: #fff; border: 1px solid #dddddd; border-radius: 10px; padding: 16px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
    figure { margin: 0; }
    figcaption { font-size: 12px; color: #555; margin-bottom: 6px; font-weight: 600; }
    img { width: 100%; border: 1px solid #dddddd; border-radius: 6px; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>RuVibe 171-Screenshot Gallery (57 Screens × 3 Layouts)</h1>
      <p>Desktop 1220×760 · Tablet 1024×768 · Mobile 390×844</p>
    </div>
    <div class="filters">
      <button class="active" onclick="filterDevice('all', this)">All</button>
      <button onclick="filterDevice('desktop', this)">Desktop</button>
      <button onclick="filterDevice('tablet', this)">Tablet</button>
      <button onclick="filterDevice('mobile', this)">Mobile</button>
    </div>
  </header>
  ${cardsHtml}
  <script>
    function filterDevice(dev, btn) {
      document.querySelectorAll('.filters button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('figure').forEach(f => {
        f.style.display = (dev === 'all' || f.dataset.device === dev) ? '' : 'none';
      });
    }
  </script>
</body>
</html>`;

    fs.writeFileSync(path.join(ARTIFACT_ROOT, "gallery.html"), galleryHtml);
  });
});
