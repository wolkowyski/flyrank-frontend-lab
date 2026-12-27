import { useRef } from "react";
import { flushSync } from "react-dom";
import { ArtworkCard } from "./ArtworkCard";
import { queryError, type Artwork } from "./model";
import { useLightHunt } from "./useLightHunt";
import { LabPage } from "../src/Frame";

export function App() {
  const hunt = useLightHunt();
  const { query, setQuery, artworks, fieldError, view, setView, saved, loading, error, shown } = hunt;

  const works = view === "saved" ? saved : artworks;
  const savedIds = new Set(saved.map((a) => a.id));
  const field = useRef<HTMLInputElement>(null);
  const savedView = useRef<HTMLButtonElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const heading = view === "saved" ? "Saved" : shown === null ? "Light picks" : `Results for “${shown}”`;

  // The wall's one status line, always on the page so a screen reader hears it change.
  function status() {
    if (view === "wall" && loading) return "Hanging the wall, one moment.";
    if (view === "wall" && error) return null; // the alert speaks
    if (works.length > 0) return <span className="visually-hidden">{`${heading}, ${works.length} on the wall`}</span>;
    return view === "saved"
      ? "No saved works yet. Go back to the wall and press Save on the ones you like."
      : "Nothing hangs here. Try another word, or hang a new wall.";
  }

  function toggleSave(artwork: Artwork) {
    const index = works.indexOf(artwork);
    flushSync(() => hunt.toggleSave(artwork));
    if (view !== "saved") return;
    // The pressed button left with its work: focus goes to the work that took its place.
    const buttons = wall.current?.querySelectorAll("button") ?? [];
    (buttons[Math.min(index, buttons.length - 1)] ?? savedView.current)?.focus();
  }

  return (
    <LabPage piece="light-hunt">
      <main id="main">
        <div className="page">
          <div className="intro">
            <h1>Light hunt</h1>
            <p>
              Artworks about light, from lanterns to sunsets, hung on a wall from the Cleveland Museum of Art. Search
              the collection, and keep the ones you like.
            </p>
          </div>

          <form
            className="controls"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void hunt.search();
              if (queryError(query)) field.current?.focus();
            }}
          >
            <div className="field">
              <label htmlFor="search">Search the collection</label>
              <div className="field-row">
                <input
                  ref={field}
                  id="search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? "search-error" : undefined}
                />
                <button type="submit">Search</button>
              </div>
              {fieldError && (
                <p id="search-error" className="field-error">
                  {fieldError}
                </p>
              )}
            </div>
          </form>

          <div className="switch">
            <button type="button" aria-pressed={view === "wall"} onClick={() => setView("wall")}>
              Wall
            </button>
            <button ref={savedView} type="button" aria-pressed={view === "saved"} onClick={() => setView("saved")}>
              Saved ({saved.length})
            </button>
            <button type="button" className="rehang" onClick={() => void hunt.hangWall()}>
              Hang a new wall
            </button>
          </div>
        </div>

        <section className="wall" aria-labelledby="wall-title" aria-busy={loading}>
          <h2 id="wall-title">{heading}</h2>
          <output className="status">{status()}</output>
          {/* A failed request keeps the works that were already hanging. */}
          {view === "wall" && error && (
            <p role="alert" className="status">
              {error}
            </p>
          )}
          {view === "wall" && loading && <BlankWall />}
          {!(view === "wall" && loading) && works.length > 0 && (
            <div className="hang" ref={wall}>
              {works.map((artwork) => (
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  saved={savedIds.has(artwork.id)}
                  onToggleSave={toggleSave}
                />
              ))}
            </div>
          )}
        </section>

        <p className="page credit">Images and data from the Cleveland Museum of Art Open Access, CC0.</p>
      </main>
    </LabPage>
  );
}

const BLANKS = ["4 / 5", "3 / 2", "1 / 1", "5 / 4", "3 / 4", "4 / 3"];

/** What hangs while the museum answers. The status line says it in words. */
function BlankWall() {
  return (
    <div className="hang" aria-hidden="true">
      {BLANKS.map((ratio) => (
        <div key={ratio} className="work work-blank">
          <div className="work-light" />
          <div className="canvas" style={{ aspectRatio: ratio }} />
        </div>
      ))}
    </div>
  );
}
