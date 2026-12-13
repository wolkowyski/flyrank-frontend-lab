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
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    // Locally, the installed Chrome; in CI, the Chromium build Playwright downloads.
    channel: process.env.CI ? undefined : "chrome",
  },
  // The two widths the brief names.
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 812 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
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
