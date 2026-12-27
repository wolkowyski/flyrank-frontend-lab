import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Plugin } from "vite";
import { AboutPiece, LabBar, LabFoot } from "./Frame";
import { Hub } from "./Hub";
import { NotFound } from "./NotFound";
import { PAPER, THEME_SCRIPT } from "./theme";

/*
  Writes what every page shares into its HTML, in the dev server and in the build:
  - the head: the theme, set before the first paint, the icon and what a shared link shows;
  - `<!-- lab:… -->` marks, replaced by the parts below. The index, the hero and the not-found page
    are plain HTML that way, with nothing for the visitor's browser to render.
*/
const parts = (base: string): Record<string, ReactNode> => ({
  hub: <Hub />,
  "hero-bar": <LabBar piece="hero" alwaysDark />,
  "hero-about": (
    <>
      <AboutPiece piece="hero" />
      <LabFoot piece="hero" />
    </>
  ),
  "not-found": <NotFound base={base} />,
});

const SITE = "https://wolkowyski.github.io/flyrank-frontend-lab/";
const FONT = "/node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2";

const COMMON = `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin />`;

/** For the pages that change theme. `<html data-theme="dark">` in the source means it is always dark. */
const THEMED = `<script>${THEME_SCRIPT}</script>
    <meta name="theme-color" content="${PAPER.light}" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="${PAPER.dark}" media="(prefers-color-scheme: dark)" />
    <script type="module" src="/src/startTheme.ts"></script>`;

/** The card a link to the page becomes when someone shares it, from the page's own title and description. */
function card(html: string, path: string): string {
  const title = /<title>([^<]+)</.exec(html)?.[1];
  const description = /name="description"\s+content="([^"]+)"/.exec(html)?.[1];
  if (!title || !description) return "";
  const properties = {
    title,
    description,
    type: "website",
    url: SITE + path.replace(/^\/|index\.html$/g, ""),
    image: `${SITE}social-preview.png`,
    "image:width": "1280",
    "image:height": "640",
    "image:alt": "Frontend lab: six small web pages, each one built around a single front-end problem",
  };
  const tags = Object.entries(properties).map(([name, value]) => `<meta property="og:${name}" content="${value}" />`);
  return [...tags, '<meta name="twitter:card" content="summary_large_image" />'].join("\n    ");
}

export function labPages(): Plugin {
  let base = "/";
  return {
    name: "lab-pages",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, { path }) {
        const themed = html.includes('data-theme="dark"') ? "" : THEMED;
        return html
          .replace("</title>", `</title>\n    ${[themed, COMMON, card(html, path)].filter(Boolean).join("\n    ")}`)
          .replace(/<!-- lab:([\w-]+) -->/g, (mark, name: string) => {
            const part = parts(base)[name];
            if (!part) throw new Error(`No shared part called "${name}" for ${mark}`);
            return renderToStaticMarkup(part);
          });
      },
    },
  };
}
