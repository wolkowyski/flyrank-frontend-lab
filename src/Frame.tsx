import { useEffect, type ReactNode } from "react";
import { ABOUT, PIECES, PORTFOLIO_URL, REPO_URL, type PieceId } from "./pieces";
import { syncThemeButtons } from "./theme";

/*
  The frame around every piece. The React pages render it themselves; the index and the hero are
  plain HTML, so src/labPages.tsx writes it into them when the site is built.
*/

type LabPiece = Exclude<PieceId, "light-designer">;

export function Monogram() {
  return (
    <a className="monogram" href={PORTFOLIO_URL} aria-label="BW, back to my portfolio">
      BW
    </a>
  );
}

export function ThemeButton() {
  // The static pages are synced by theme.ts when it starts; here the button arrives later.
  useEffect(syncThemeButtons, []);
  return (
    <button type="button" className="theme-button" data-theme-button aria-label="Dark mode">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g className="sun">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </g>
        <path className="moon" d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" />
      </svg>
    </button>
  );
}

const fromPiece = (href: string) => (href.startsWith("http") ? href : `../${href}`);

interface LabBarProps {
  piece: LabPiece;
  /** The hero is dark in both themes, so it has nothing to switch. */
  alwaysDark?: boolean;
}

export function LabBar({ piece, alwaysDark = false }: LabBarProps) {
  return (
    <header className="lab-bar">
      <Monogram />
      <span className="lab-node">Frontend lab, week {ABOUT[piece].week}</span>
      <a className="lab-all" href="../">
        All pieces
      </a>
      <nav aria-label="Pieces" className="lab-pieces">
        <ul className="lab-strip">
          {PIECES.map(({ id, name, href }) => (
            <li key={id}>
              <a href={fromPiece(href)} aria-current={id === piece ? "page" : undefined}>
                <span className="led-name">{name}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {alwaysDark ? null : <ThemeButton />}
    </header>
  );
}

/** What the piece is about, under it: whoever only wants to try it never has to read past the fold. */
export function AboutPiece({ piece }: { piece: LabPiece }) {
  const { notes, links } = ABOUT[piece];
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <h2 id="about-title">About this piece</h2>
      <div className="about-notes">
        {notes.map(({ title, text }) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <p className="about-links">
        {links.map(({ label, href }) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </p>
    </section>
  );
}

export function LabFoot({ piece }: { piece: LabPiece }) {
  const index = PIECES.findIndex((p) => p.id === piece);
  const before = PIECES[index - 1];
  const after = PIECES[index + 1];
  return (
    <footer className="lab-foot">
      <nav aria-label="Previous and next piece">
        {before ? (
          <a href={fromPiece(before.href)}>
            <span>Previous:</span> {before.name}
          </a>
        ) : null}
        {after ? (
          <a href={fromPiece(after.href)}>
            <span>Next:</span> {after.name}
          </a>
        ) : null}
      </nav>
      <nav aria-label="Outside the lab">
        <a href={PORTFOLIO_URL}>My portfolio</a>
        <a href={REPO_URL}>Source</a>
      </nav>
    </footer>
  );
}

interface LabPageProps {
  piece: LabPiece;
  children: ReactNode;
}

/** A React piece inside its frame: the bar, the piece's own <main>, its notes and the way on. */
export function LabPage({ piece, children }: LabPageProps) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <LabBar piece={piece} />
      {children}
      <AboutPiece piece={piece} />
      <LabFoot piece={piece} />
    </>
  );
}
