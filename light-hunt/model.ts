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
const positive = (n: number) => Number.isFinite(n) && n > 0;

export function toArtwork(raw: unknown): Artwork | null {
  if (!isRec(raw)) return null;
  const { id, title } = raw;
  const web = isRec(raw.images) ? raw.images.web : null;
  if (typeof id !== "number" || typeof title !== "string" || title === "" || !isRec(web)) return null;

  // The API sends the size as strings; an image without a usable size cannot be laid out.
  const width = Number(web.width);
  const height = Number(web.height);
  if (typeof web.url !== "string" || web.url === "" || !positive(width) || !positive(height)) return null;

  const creator = Array.isArray(raw.creators) && isRec(raw.creators[0]) ? str(raw.creators[0].description) : "";
  return {
    id,
    title,
    artist: creator || "Unknown artist",
    date: str(raw.creation_date),
    technique: str(raw.technique),
    image: web.url,
    width,
    height,
    url: str(raw.url),
  };
}

export function queryError(query: string): string | null {
  return query.trim().length < MIN_QUERY ? `Type at least ${MIN_QUERY} characters to search.` : null;
}

// Fisher-Yates on a copy, so the input is never mutated.
export function shuffle<T>(items: T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export async function lightWall(
  search: (query: string) => Promise<Artwork[]>,
  random = Math.random,
): Promise<Artwork[]> {
  const seeds = shuffle(LIGHT_SEEDS, random).slice(0, SEEDS_PER_WALL);
  // One slow or failing keyword should not leave the wall empty: hang what the others found,
  // and only report an error when there is nothing at all to show.
  const results = await Promise.allSettled(seeds.map(search));
  const found = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const failure = results.find((r) => r.status === "rejected");
  if (found.length === 0 && failure) throw failure.reason;
  const byId = new Map(found.map((a) => [a.id, a]));
  return shuffle([...byId.values()], random).slice(0, WALL_SIZE);
}

function isArtwork(v: unknown): v is Artwork {
  return (
    isRec(v) &&
    typeof v.id === "number" &&
    typeof v.title === "string" &&
    typeof v.artist === "string" &&
    typeof v.date === "string" &&
    typeof v.technique === "string" &&
    typeof v.image === "string" &&
    typeof v.url === "string" &&
    typeof v.width === "number" &&
    positive(v.width) &&
    typeof v.height === "number" &&
    positive(v.height)
  );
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
