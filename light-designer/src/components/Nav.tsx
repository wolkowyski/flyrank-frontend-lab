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
    <ul className="flex flex-wrap gap-1">
      {LINKS.map(({ href, label }) => {
        const current = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className="block px-3 py-2 font-semibold no-underline hover:underline aria-[current=page]:bg-ink aria-[current=page]:text-paper"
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
    <nav aria-label="Main">
      <Suspense fallback={<Links pathname={null} />}>
        <CurrentLinks />
      </Suspense>
    </nav>
  );
}
