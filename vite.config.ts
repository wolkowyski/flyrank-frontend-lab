/// <reference types="vitest/config" />
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const pages = [
  ["main", page("index.html")],
  ["buttons", page("buttons/index.html")],
  ["hero", page("hero/index.html")],
  ["bench", page("strip-bench/index.html")],
  ["playground", page("playground/index.html")],
] as const;

export default defineConfig({
  // GitHub Pages serves the site from /flyrank-frontend-lab/; the workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      // One entry per assignment page; a page joins the build once its folder exists.
      input: Object.fromEntries(pages.filter(([, path]) => existsSync(path))),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", "dist/**", "e2e/**"],
    css: false,
  },
});
