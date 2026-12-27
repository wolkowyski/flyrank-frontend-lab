import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Plugin } from "vite";
import { AboutPiece, LabBar, LabFoot } from "./Frame";
import { Hub } from "./Hub";
import { THEME_SCRIPT } from "./theme";

/*
  Writes what every page shares into its HTML, in the dev server and in the build:
  - the head: the theme, set before the first paint, the icon and the color of the browser's bar;
  - `<!-- lab:… -->` marks, replaced by the parts below. The index and the hero are plain HTML that
    way, with nothing for the visitor's browser to render.
*/
const PARTS: Record<string, ReactNode> = {
  hub: <Hub />,
  "hero-bar": <LabBar piece="hero" alwaysDark />,
  "hero-about": (
    <>
      <AboutPiece piece="hero" />
      <LabFoot piece="hero" />
    </>
  ),
};

const FONT = "/node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2";

/** `<html data-theme="dark">` in the source means the page is always dark. */
const HEAD = `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin />
    <script type="module" src="/src/startTheme.ts"></script>`;
const THEMED = `<script>${THEME_SCRIPT}</script>
    <meta name="theme-color" content="#ecebe4" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#121715" media="(prefers-color-scheme: dark)" />
    ${HEAD}`;

export function labPages(): Plugin {
  return {
    name: "lab-pages",
    transformIndexHtml: {
      order: "pre",
      handler: (html) =>
        html
          .replace("</title>", `</title>\n    ${html.includes('data-theme="dark"') ? HEAD : THEMED}`)
          .replace(/<!-- lab:([\w-]+) -->/g, (mark, name: string) => {
            const part = PARTS[name];
            if (!part) throw new Error(`No shared part called "${name}" for ${mark}`);
            return renderToStaticMarkup(part);
          }),
    },
  };
}
