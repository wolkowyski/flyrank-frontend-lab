import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // No user agent gets blocking metadata (FE-10). Every page's metadata is static, so it is in the
  // <head> of the prerendered shell for everyone. With the default list, Vercel served bots like
  // Lighthouse that shell but the bot-mode payload, and hydration failed (React #418).
  htmlLimitedBots: /(?!)/,
  turbopack: {
    // The app imports the lab's shared tokens from ../src, so Turbopack resolves from the lab root.
    root: path.join(import.meta.dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
