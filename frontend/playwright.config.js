import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
    timeout: 60000,
  },
  projects: [
    { name: "mobile-390x844", use: { viewport: { width: 390, height: 844 } } },
    { name: "tablet-768x1024", use: { viewport: { width: 768, height: 1024 } } },
    { name: "tablet-1024x768", use: { viewport: { width: 1024, height: 768 } } },
    { name: "desktop-1220x760", use: { viewport: { width: 1220, height: 760 } } },
    { name: "desktop-1366x768", use: { viewport: { width: 1366, height: 768 } } },
    { name: "desktop-1536x864", use: { viewport: { width: 1536, height: 864 } } },
    { name: "desktop-1920x1080", use: { viewport: { width: 1920, height: 1080 } } },
  ],
});
