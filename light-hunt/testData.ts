import type { Artwork } from "./model";

// Shared by the unit and component tests of this page.

/** One item as the Cleveland Museum of Art API sends it (sizes come as strings). */
export const rawItem = {
  id: 1,
  title: "Lantern at night",
  creation_date: "1890",
  creators: [{ description: "Vincent van Gogh (Dutch, 1853-1890)" }],
  technique: "oil on canvas",
  images: { web: { url: "https://img/1.jpg", width: "800", height: "600" } },
  url: "https://museum/1",
};

export const art = (id: number): Artwork => ({
  id,
  title: `Work ${id}`,
  artist: `Artist ${id}`,
  date: "1900",
  technique: "oil on canvas",
  image: `https://img/${id}.jpg`,
  width: 800,
  height: 600,
  url: `https://museum/${id}`,
});
