import { useCallback, useEffect, useRef, useState } from "react";
import { lightWall, parseSaved, queryError, toggleSaved, type Artwork } from "./model";
import { searchArtworks } from "./museum";

export const SAVED_KEY = "light-hunt:saved";

export type View = "wall" | "saved";

// A blocked localStorage (private mode, policy) throws on access: the page works without it.
function readSaved(): Artwork[] {
  try {
    return parseSaved(localStorage.getItem(SAVED_KEY));
  } catch {
    return [];
  }
}

function writeSaved(saved: Artwork[]) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  } catch {
    // Quota or blocked storage: saving still works for this visit.
  }
}

const messageOf = (err: unknown) =>
  err instanceof Error && err.message ? err.message : "Something went wrong. Try again.";

export function useLightHunt() {
  const [query, setQuery] = useState("");
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  // The query the wall answers, or null for a random wall. A "picks" sentinel string would
  // collide with someone searching for the word "picks".
  const [shown, setShown] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // A rejected query belongs next to the search field (aria-invalid); a failed request does not.
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [view, setView] = useState<View>("wall");
  const [saved, setSaved] = useState<Artwork[]>(readSaved);
  // Only the latest request may update the wall; slower older ones are dropped.
  const latest = useRef(0);

  // Callers mark loading/error before calling; the first load starts as loading already.
  // On failure the wall stays as it was: a broken request should not empty the page.
  const load = useCallback(async (request: () => Promise<Artwork[]>, label: string | null) => {
    const id = ++latest.current;
    try {
      const found = await request();
      if (id !== latest.current) return;
      setArtworks(found);
      setShown(label);
    } catch (err) {
      if (id !== latest.current) return;
      setError(messageOf(err));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  const hangWall = useCallback(() => {
    setView("wall");
    setLoading(true);
    setError(null);
    return load(() => lightWall(searchArtworks), null);
  }, [load]);

  const search = useCallback(() => {
    const problem = queryError(query);
    setFieldError(problem);
    if (problem) return Promise.resolve();
    const term = query.trim();
    setView("wall");
    setLoading(true);
    setError(null);
    return load(() => searchArtworks(term), term);
  }, [query, load]);

  const toggleSave = useCallback((artwork: Artwork) => setSaved((current) => toggleSaved(current, artwork)), []);

  // Fetching on mount is synchronizing with an external system; the state is set after the await.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void load(() => lightWall(searchArtworks), null);
  }, [load]);

  useEffect(() => writeSaved(saved), [saved]);

  return {
    query,
    setQuery,
    artworks,
    shown,
    loading,
    error,
    fieldError,
    view,
    setView,
    saved,
    hangWall,
    search,
    toggleSave,
  };
}
