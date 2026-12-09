import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  title: { default: "Light designer", template: "%s · Light designer" },
  description: "Describe a mood and get a scene for the LED strip behind my monitor.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={schibsted.variable}>
      <body className="flex min-h-dvh flex-col">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="border-b border-rule">
          <div className="mx-auto flex w-[min(100%-2*var(--gutter),64rem)] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
            <p className="flex items-center gap-2 font-bold">
              <span aria-hidden="true" className="size-3 rounded-full bg-node-frontend" />
              Light designer
            </p>
            <Nav />
          </div>
        </header>
        <main id="main" className="page flex-1">
          {children}
        </main>
        <footer className="border-t border-rule">
          <p className="mx-auto w-[min(100%-2*var(--gutter),64rem)] py-4 text-(length:--step--1) text-graphite">
            Part of my <a href="https://wolkowyski.github.io/flyrank-frontend-lab/">FlyRank front-end lab</a>. No API
            keys: the model runs in your browser, or a demo mode says so.
          </p>
        </footer>
      </body>
    </html>
  );
}
