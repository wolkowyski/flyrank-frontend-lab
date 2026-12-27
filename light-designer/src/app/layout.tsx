import type { Metadata, Viewport } from "next";
import { Fragment_Mono, Schibsted_Grotesk } from "next/font/google";
import { Nav } from "@/components/Nav";
import { ThemeButton } from "@/components/ThemeButton";
import { PAPER, THEME_SCRIPT } from "../../../src/theme";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });
const fragment = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--font-fragment" });

const LAB = "https://wolkowyski.github.io/flyrank-frontend-lab/";
const DESCRIPTION = "Describe a mood and get a scene for the LED strip behind my monitor.";

export const metadata: Metadata = {
  title: { default: "Light designer", template: "%s · Light designer" },
  description: DESCRIPTION,
  // What a shared link shows; the picture is the lab's, with this app in it.
  openGraph: {
    title: "Light designer",
    description: DESCRIPTION,
    type: "website",
    url: "https://light-designer-rouge.vercel.app/",
    images: [{ url: `${LAB}social-preview.png`, width: 1280, height: 640, alt: "The six pieces of my front-end lab" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: PAPER.light },
    { media: "(prefers-color-scheme: dark)", color: PAPER.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below sets data-theme before React wakes up, so the two never match here.
    <html lang="en" className={`${schibsted.variable} ${fragment.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {/* The lab's shared bar (frame.css), with the app's nav where the other pages have the strip. */}
        <header className="lab-bar">
          <a className="monogram" href="https://wolkowyski.github.io/flyrank/" aria-label="BW, back to my portfolio">
            BW
          </a>
          <span className="lab-node">Light designer</span>
          <a className="lab-all" href={LAB}>
            All pieces
          </a>
          <Nav />
          <ThemeButton />
        </header>
        <main id="main" className="page flex-1">
          {children}
        </main>
        <footer className="border-t border-rule">
          <p className="px-(--gutter) py-4 text-(length:--step--1) text-graphite">
            Part of my <a href={LAB}>FlyRank front-end lab</a>. The model runs on Groq&apos;s free tier from this
            app&apos;s server; without a key, a demo mode says so.
          </p>
        </footer>
      </body>
    </html>
  );
}
