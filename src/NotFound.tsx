import { Monogram, ThemeButton } from "./Frame";
import { PIECES, PORTFOLIO_URL } from "./pieces";

/** GitHub Pages shows this for any address of the lab that does not exist, however deep, so its links start at the base. */
export function NotFound({ base }: { base: string }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="lab-bar">
        <Monogram />
        <span className="lab-node">Frontend lab</span>
        <a className="lab-all" href={base}>
          All pieces
        </a>
        <ThemeButton />
      </header>
      <main id="main" className="page">
        <div className="intro">
          <h1>This light is off</h1>
          <p>There is no page at this address. These are the ones that turn on:</p>
        </div>
        <ul className="ways">
          {PIECES.map(({ id, name, href }) => (
            <li key={id}>
              <a href={href.startsWith("http") ? href : base + href}>{name}</a>
            </li>
          ))}
        </ul>
        <p className="ways-home">
          Or go to <a href={base}>the index of the lab</a> or to <a href={PORTFOLIO_URL}>my portfolio</a>.
        </p>
      </main>
    </>
  );
}
