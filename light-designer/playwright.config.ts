import { defineConfig, devices } from "@playwright/test";

// Run from the lab root: npx playwright test -c light-designer. It tests the production build
// (npm run build first), the same output Vercel serves.
const port = 3200;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never", outputFolder: "playwright-report" }]] : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    // The two widths the brief names, in Chrome: locally the installed Chrome, in CI Playwright's Chromium.
    ...[
      { name: "phone", viewport: { width: 375, height: 812 } },
      { name: "desktop", viewport: { width: 1280, height: 800 } },
    ].map(({ name, viewport }) => ({
      name,
      use: { ...devices["Desktop Chrome"], viewport, channel: process.env.CI ? undefined : "chrome" },
    })),
    // FE-11's cross-browser pass: Firefox, Safari's engine on the desktop, and an iPhone's
    // viewport, touch and user agent on that same engine (an emulation, not a real iPhone).
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "safari", use: devices["Desktop Safari"] },
    { name: "mobile-safari", use: devices["iPhone 13"] },
  ],
  webServer: {
    command: `npx next start -p ${port}`,
    // The deterministic demo engine, even when .env.local has a Groq key: tests never call the real model.
    env: { CHAT_MODE: "demo" },
    url: `http://localhost:${port}/api/health`,
    // Always its own server: a reused one might not run in demo mode.
    reuseExistingServer: false,
  },
});
