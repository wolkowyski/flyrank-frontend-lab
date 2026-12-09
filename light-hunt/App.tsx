import { ArtworkCard } from "./ArtworkCard";
import { useLightHunt } from "./useLightHunt";

export function App() {
  const hunt = useLightHunt();
  const { query, setQuery, artworks, fieldError, view, setView, saved, loading, error, shown } = hunt;

  const works = view === "saved" ? saved : artworks;
  const savedIds = new Set(saved.map((a) => a.id));
  const heading = view === "saved" ? "Saved" : shown === null ? "Light picks" : `Results for “${shown}”`;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="lab-bar">
        <span className="lab-node">Frontend lab, week 3</span>
        <a href="../">All pieces</a>
      </header>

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
            }}
          >
            <div className="field">
              <label htmlFor="search">Search the collection</label>
              <div className="field-row">
                <input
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
            <button type="button" aria-pressed={view === "saved"} onClick={() => setView("saved")}>
              Saved ({saved.length})
            </button>
            <button type="button" className="rehang" onClick={() => void hunt.hangWall()}>
              Hang a new wall
            </button>
          </div>
        </div>

        <section className="wall" aria-labelledby="wall-title" aria-busy={loading}>
          <h2 id="wall-title">{heading}</h2>
          {view === "saved" ? (
            works.length === 0 && (
              <p className="status">No saved works yet. Go back to the wall and press Save on the ones you like.</p>
            )
          ) : loading ? (
            <p className="status">Hanging the wall, one moment.</p>
          ) : error ? (
            // A failed request keeps the works that were already hanging.
            <p role="alert" className="status">
              {error}
            </p>
          ) : (
            works.length === 0 && <p className="status">Nothing hangs here. Try another word, or hang a new wall.</p>
          )}
          {!(view === "wall" && loading) && works.length > 0 && (
            <div className="hang">
              {works.map((artwork) => (
                <ArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  saved={savedIds.has(artwork.id)}
                  onToggleSave={hunt.toggleSave}
                />
              ))}
            </div>
          )}
        </section>

        <p className="page credit">Images and data from the Cleveland Museum of Art Open Access, CC0.</p>
      </main>
    </>
  );
}
