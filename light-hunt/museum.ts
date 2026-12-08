import { toArtwork, type Artwork } from "./model";

const ENDPOINT = "https://openaccess-api.clevelandart.org/api/artworks/";
const FIELDS = "id,title,creation_date,creators,technique,images,url";

export async function searchArtworks(query: string, limit = 20): Promise<Artwork[]> {
  const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&has_image=1&limit=${limit}&fields=${FIELDS}`;
  // fetch only rejects when the network fails, and its message ("Failed to fetch") means
  // nothing to a visitor, so it is replaced with one that says what to do.
  const response = await fetch(url).catch(() => {
    throw new Error("Could not reach the museum. Check your connection and try again.");
  });
  if (!response.ok) {
    throw new Error(`The museum search failed (HTTP ${response.status}). Try again in a moment.`);
  }
  // A proxy or a bot check can answer with an HTML page; that is an unexpected response too.
  const body: unknown = await response.json().catch(() => null);
  const data = typeof body === "object" && body !== null ? (body as { data?: unknown }).data : undefined;
  if (!Array.isArray(data)) throw new Error("The museum sent an unexpected response. Try again in a moment.");
  return data.flatMap((item) => toArtwork(item) ?? []);
}
