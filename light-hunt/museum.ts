import { toArtwork, type Artwork } from "./model";

const ENDPOINT = "https://openaccess-api.clevelandart.org/api/artworks/";
const FIELDS = "id,title,creation_date,creators,technique,images,url";

export async function searchArtworks(query: string, limit = 20): Promise<Artwork[]> {
  const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&has_image=1&limit=${limit}&fields=${FIELDS}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`The museum search failed (HTTP ${response.status}). Try again in a moment.`);
  }
  const body: unknown = await response.json();
  const data = typeof body === "object" && body !== null ? (body as { data?: unknown }).data : undefined;
  if (!Array.isArray(data)) {
    throw new Error("The museum sent an unexpected response with no artworks list.");
  }
  return data.flatMap((item) => toArtwork(item) ?? []);
}
