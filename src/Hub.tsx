import { Monogram, ThemeButton } from "./Frame";
import { CERTIFICATE_URL, DELIVERIES, ENTRIES, PORTFOLIO_URL, REPO_URL, type Entry } from "./pieces";

/* The index. It has no script of its own to wait for: src/labPages.tsx writes it into index.html. */

/** The fifteen assignments as the LED strip of the track; the wired ones are the light designer's. */
function Strip() {
  return (
    <nav className="track" aria-label="The fifteen assignments">
      <ol className="track-leds">
        {DELIVERIES.map(({ week, title, target, designer }, i) => (
          <li key={target} data-designer={designer || undefined} style={{ "--i": i } as React.CSSProperties}>
            <a href={`#${target}`}>
              <span className="track-led" aria-hidden="true" />
              <span className="track-week" aria-hidden="true">
                {week}
              </span>
              <span className="led-name">
                Week {week}: {title}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <p className="track-legend">Light designer, built in seven of them</p>
    </nav>
  );
}

function Picture({ file, theme }: { file: string; theme?: "light" | "dark" }) {
  return (
    <img
      className={theme && `on-${theme}`}
      src={`/src/previews/${file}.webp`}
      alt=""
      width="885"
      height="525"
      loading="lazy"
    />
  );
}

function Preview({ entry }: { entry: Entry }) {
  const { name, alt, sameInBoth, recording } = entry.preview;
  return (
    <div className="preview">
      {/* The link repeats the first one of the row, so it is only for the pointer. */}
      <a href={entry.links[0]!.href} tabIndex={-1} aria-hidden="true">
        {sameInBoth ? (
          <Picture file={name} />
        ) : (
          // The one of the other theme is hidden and lazy, so it is never downloaded.
          <>
            <Picture file={`${name}-light`} theme="light" />
            <Picture file={`${name}-dark`} theme="dark" />
          </>
        )}
      </a>
      <span className="visually-hidden">{alt}.</span>
      {recording ? (
        <button
          type="button"
          className="preview-play"
          data-recording={recording}
          aria-pressed="false"
          aria-label={`Play the recording of ${entry.title}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className="play" d="M8.5 5.5v13l10-6.5z" />
            <path className="stop" d="M7.5 7.5h9v9h-9z" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

function Piece({ entry }: { entry: Entry }) {
  return (
    <li className="piece" id={entry.id}>
      <p className="piece-week">Week {entry.week}</p>
      <div className="piece-body">
        <h2>{entry.title}</h2>
        <p>{entry.summary}</p>
        <p className="piece-links">
          {entry.links.map(({ label, href }) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </p>
      </div>
      <Preview entry={entry} />
      {entry.assignments ? (
        <ol className="piece-assignments">
          {entry.assignments.map(({ id, week, title, summary, link }) => (
            <li key={id} id={id}>
              <span className="piece-week">Week {week}</span>
              <div>
                <h3>{title}</h3>
                <p>{summary}</p>
              </div>
              <a href={link.href} aria-label={`${link.label}: ${title}`}>
                {link.label}
              </a>
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
}

export function Hub() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="lab-bar hub-bar">
        <Monogram />
        <a href={PORTFOLIO_URL}>Braian Wolkowyski · FlyRank internship</a>
        <ThemeButton />
      </div>

      <header className="hub-head">
        <h1>Frontend lab</h1>
        <p className="hub-lede">
          Assignments from the Front-end AI Engineering track of the FlyRank AI internship. I mostly build backends, so
          I picked the frontend problems that backend people tend to skip: state you can see, keyboard paths, motion
          with a reason and graphics that load responsibly.
        </p>
        <p className="hub-track">
          Fifteen assignments in eight weeks, one light each. Track certified on December 7, 2026:{" "}
          <a href={CERTIFICATE_URL}>verify the certificate</a>.
        </p>
        <Strip />
      </header>

      <main id="main">
        <ol className="pieces">
          {ENTRIES.map((entry) => (
            <Piece key={entry.id} entry={entry} />
          ))}
        </ol>
      </main>

      <footer className="lab-foot">
        <p>
          Source on <a href={REPO_URL}>GitHub</a>. Built with Vite, React and TypeScript; tested with Vitest and
          Playwright.
        </p>
        <nav aria-label="Outside the lab">
          <a href={PORTFOLIO_URL}>My portfolio</a>
        </nav>
      </footer>
    </>
  );
}
