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
        {/* The lab's shared bar (tokens.css), with the app's nav where the other pages link home. */}
        <header className="lab-bar items-center">
          <span className="lab-node">Light designer</span>
          <Nav />
        </header>
        <main id="main" className="page flex-1">
          {children}
        </main>
        <footer className="border-t border-rule">
          <p className="px-(--gutter) py-4 text-(length:--step--1) text-graphite">
            Part of my <a href="https://wolkowyski.github.io/flyrank-frontend-lab/">FlyRank front-end lab</a>. The model
            runs on Groq&apos;s free tier from this app&apos;s server; without a key, a demo mode says so.
          </p>
        </footer>
      </body>
    </html>
  );
}
