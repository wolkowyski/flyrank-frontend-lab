"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const LINKS = [
  { href: "/", label: "Designer" },
  { href: "/scenes", label: "Scenes" },
  { href: "/settings", label: "Settings" },
  { href: "/health", label: "Health" },
] as const;

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex justify-between rounded-full border border-rule bg-sheet p-0.75">
      {LINKS.map(({ href, label }) => {
        const current = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className="block rounded-full px-3.5 py-1.5 no-underline hover:bg-paper-deep aria-[current=page]:bg-ink aria-[current=page]:text-paper"
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentLinks() {
  return <Links pathname={usePathname()} />;
}

// On a dynamic route the path is only known at request time, so the static shell ships the
// links without a current page and the highlight streams in.
export function Nav() {
  return (
    <nav aria-label="Main" className="lab-pieces">
      <Suspense fallback={<Links pathname={null} />}>
        <CurrentLinks />
      </Suspense>
    </nav>
  );
}
