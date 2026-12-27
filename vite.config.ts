/// <reference types="vitest/config" />
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { labPages } from "./src/labPages";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const pages = [
  ["main", page("index.html")],
  ["not-found", page("404.html")],
  ["buttons", page("buttons/index.html")],
  ["hero", page("hero/index.html")],
  ["bench", page("strip-bench/index.html")],
  ["playground", page("playground/index.html")],
  ["light-hunt", page("light-hunt/index.html")],
] as const;

export default defineConfig({
  // GitHub Pages serves the site from /flyrank-frontend-lab/; the workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  plugins: [labPages(), react(), tailwindcss()],
  resolve: {
    // "@/..." is the import root shadcn/ui generates; it only exists for the playground page.
    alias: { "@": page("playground/shadcn") },
    // light-designer/ has its own node_modules: its component tests must share the root's React,
    // or hooks run against a second copy and crash.
    dedupe: ["react", "react-dom"],
  },
  build: {
    // The 3D chunk (three.js + React Three Fiber, ~250 kB gzipped) is lazy-loaded on purpose,
    // so its size is known and accepted; the warning would only be noise.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // One entry per assignment page; a page joins the build once its folder exists.
      input: Object.fromEntries(pages.filter(([, path]) => existsSync(path))),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    // .claude/ holds local git worktrees (other branches checked out); their tests are not this tree's.
    exclude: ["**/node_modules/**", "dist/**", "**/.next/**", "**/e2e/**", ".claude/**"],
    css: false,
    // useChat comes from light-designer/node_modules; inlined, it goes through the dedupe above
    // and its hooks run on the root's React instead of a second copy.
    server: { deps: { inline: ["@ai-sdk/react"] } },
  },
});
