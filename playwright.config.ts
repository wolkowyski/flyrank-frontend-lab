import { defineConfig, devices } from "@playwright/test";

// The site is tested as built, through `vite preview`, under the same base path GitHub Pages
// uses when BASE_PATH is set (CI sets it), so broken asset paths show up here first.
const base = process.env.BASE_PATH ?? "/";
const port = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}${base}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      // Locally, the installed Chrome; in CI, the Chromium build Playwright downloads.
      use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" },
    },
    {
      name: "phone",
      use: { ...devices["Pixel 7"], channel: process.env.CI ? undefined : "chrome" },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}${base}`,
    reuseExistingServer: !process.env.CI,
  },
});
