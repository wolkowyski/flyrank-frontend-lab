// Pure model for the Light hunt page: no React, no fetch, no localStorage.

export type Artwork = {
  id: number;
  title: string;
  artist: string;
  date: string;
  technique: string;
  image: string;
  width: number;
  height: number;
  url: string;
};

export const MIN_QUERY = 2;
export const WALL_SIZE = 20;
const SEEDS_PER_WALL = 6;
// Enough per keyword to fill the wall after duplicates drop out, without downloading 6 x 20.
export const SEED_LIMIT = 8;
export const LIGHT_SEEDS = [
  "lantern",
  "candle",
  "moonlight",
  "sunset",
  "fire",
  "lamp",
  "window",
  "star",
  "dawn",
  "torch",
  "lighthouse",
  "snow",
];

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const filled = (v: unknown): v is string => typeof v === "string" && v !== "";
const positive = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;

// One rule set for the API and for localStorage, so a saved artwork is always one the page
// could have shown: a whole-number id, a title, an image and a size to lay it out with.
function isArtwork(v: unknown): v is Artwork {
  return (
    isRec(v) &&
    Number.isInteger(v.id) &&
    filled(v.title) &&
    filled(v.image) &&
    positive(v.width) &&
    positive(v.height) &&
    typeof v.artist === "string" &&
    typeof v.date === "string" &&
    typeof v.technique === "string" &&
    typeof v.url === "string"
  );
}

export function toArtwork(raw: unknown): Artwork | null {
  if (!isRec(raw)) return null;
  const web = isRec(raw.images) && isRec(raw.images.web) ? raw.images.web : {};
  const creator = Array.isArray(raw.creators) && isRec(raw.creators[0]) ? str(raw.creators[0].description) : "";
  const artwork = {
    id: raw.id,
    title: raw.title,
    artist: creator || "Unknown artist",
    date: str(raw.creation_date),
    technique: str(raw.technique),
    image: web.url,
    // The API sends the size as strings.
    width: Number(web.width),
    height: Number(web.height),
    url: str(raw.url),
  };
  return isArtwork(artwork) ? artwork : null;
}

export function queryError(query: string): string | null {
  return query.trim().length < MIN_QUERY ? `Type at least ${MIN_QUERY} characters to search.` : null;
}

// Fisher-Yates on a copy, so the input is never mutated.
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export async function lightWall(
  search: (query: string, limit: number) => Promise<Artwork[]>,
  random = Math.random,
): Promise<Artwork[]> {
  const seeds = shuffle(LIGHT_SEEDS, random).slice(0, SEEDS_PER_WALL);
  // One slow or failing keyword should not leave the wall empty: hang what the others found,
  // and only report an error when there is nothing at all to show.
  // The limit is explicit: seeds.map(search) would pass the array index as the limit.
  const results = await Promise.allSettled(seeds.map((seed) => search(seed, SEED_LIMIT)));
  const found = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const failure = results.find((r) => r.status === "rejected");
  if (found.length === 0 && failure) throw failure.reason;
  const byId = new Map(found.map((a) => [a.id, a]));
  return shuffle([...byId.values()], random).slice(0, WALL_SIZE);
}

// Stored data is untrusted: invalid entries are dropped, never thrown on.
export function parseSaved(json: string | null): Artwork[] {
  if (json === null) return [];
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const byId = new Map<number, Artwork>();
  for (const item of data) if (isArtwork(item) && !byId.has(item.id)) byId.set(item.id, item);
  return [...byId.values()];
}

export function toggleSaved(saved: Artwork[], artwork: Artwork): Artwork[] {
  return saved.some((a) => a.id === artwork.id) ? saved.filter((a) => a.id !== artwork.id) : [...saved, artwork];
}
