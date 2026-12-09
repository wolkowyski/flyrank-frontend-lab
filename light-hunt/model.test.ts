import { describe, expect, it, vi } from "vitest";
import {
  LIGHT_SEEDS,
  MIN_QUERY,
  WALL_SIZE,
  lightWall,
  SEED_LIMIT,
  parseSaved,
  queryError,
  shuffle,
  toArtwork,
  toggleSaved,
  type Artwork,
} from "./model";

const rawItem = {
  id: 1,
  title: "Lantern at night",
  creation_date: "1890",
  creators: [{ description: "Vincent van Gogh (Dutch, 1853-1890)" }],
  technique: "oil on canvas",
  images: { web: { url: "https://img/1.jpg", width: "800", height: "600" } },
  url: "https://museum/1",
};

const art = (id: number): Artwork => ({
  id,
  title: `Work ${id}`,
  artist: "Someone",
  date: "1900",
  technique: "oil",
  image: `https://img/${id}.jpg`,
  width: 100,
  height: 50,
  url: `https://museum/${id}`,
});

describe("toArtwork", () => {
  it("maps a complete item and turns the dimensions into numbers", () => {
    expect(toArtwork(rawItem)).toEqual({
      id: 1,
      title: "Lantern at night",
      artist: "Vincent van Gogh (Dutch, 1853-1890)",
      date: "1890",
      technique: "oil on canvas",
      image: "https://img/1.jpg",
      width: 800,
      height: 600,
      url: "https://museum/1",
    });
  });

  it("falls back when optional fields are missing", () => {
    const result = toArtwork({ id: 2, title: "T", images: rawItem.images });
    expect(result).toMatchObject({ artist: "Unknown artist", date: "", technique: "", url: "" });
  });

  it.each([
    ["id", { ...rawItem, id: undefined }],
    ["title", { ...rawItem, title: "" }],
    ["images", { ...rawItem, images: undefined }],
    ["web image", { ...rawItem, images: { web: null } }],
    ["web url", { ...rawItem, images: { web: { width: "1", height: "1" } } }],
    ["web size", { ...rawItem, images: { web: { url: "u", width: "x", height: "0" } } }],
  ])("returns null when the %s is missing", (_name, raw) => {
    expect(toArtwork(raw)).toBeNull();
  });

  it.each([null, undefined, 42, "text", []])("returns null for %j", (raw) => {
    expect(toArtwork(raw)).toBeNull();
  });
});

describe("queryError", () => {
  it("rejects queries shorter than MIN_QUERY after trimming", () => {
    expect(queryError("")).toMatch(/at least/i);
    expect(queryError("   a  ")).not.toBeNull();
  });

  it("accepts queries of MIN_QUERY characters or more", () => {
    expect(queryError("a".repeat(MIN_QUERY))).toBeNull();
    expect(queryError("  moon ")).toBeNull();
  });
});

describe("shuffle", () => {
  it("keeps the same items and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual(input);
  });

  it("is deterministic for a given random source", () => {
    const make = () => {
      let n = 0;
      return () => (n += 0.37) % 1;
    };
    expect(shuffle([1, 2, 3, 4, 5], make())).toEqual(shuffle([1, 2, 3, 4, 5], make()));
  });
});

describe("lightWall", () => {
  it("runs 6 distinct seed searches, dedupes by id and caps at WALL_SIZE", async () => {
    const search = vi.fn<(q: string) => Promise<Artwork[]>>(async () => Array.from({ length: 10 }, (_, i) => art(i)));
    const wall = await lightWall(search);
    expect(search).toHaveBeenCalledTimes(6);
    const queries = search.mock.calls.map(([q]) => q);
    expect(new Set(queries).size).toBe(6);
    queries.forEach((q) => expect(LIGHT_SEEDS).toContain(q));
    expect(wall).toHaveLength(10);
    expect(new Set(wall.map((a) => a.id)).size).toBe(10);
  });

  it("asks every seed for SEED_LIMIT works, never for the map index", async () => {
    const search = vi.fn<(q: string, limit: number) => Promise<Artwork[]>>(async () => [art(1)]);
    await lightWall(search);
    expect(search.mock.calls.map(([, limit]) => limit)).toEqual(Array(6).fill(SEED_LIMIT));
  });

  it("returns at most WALL_SIZE artworks", async () => {
    let next = 0;
    const search = async () => Array.from({ length: 10 }, () => art(next++));
    expect(await lightWall(search)).toHaveLength(WALL_SIZE);
  });

  it("hangs what the other searches found when one of them fails", async () => {
    let call = 0;
    const search = async () => {
      call++;
      if (call === 1) throw new Error("timeout");
      return [art(call)];
    };
    expect((await lightWall(search)).map((a) => a.id).sort()).toEqual([2, 3, 4, 5, 6]);
  });

  it("rejects with the first error only when every search fails", async () => {
    const search = vi.fn<(q: string) => Promise<Artwork[]>>().mockRejectedValue(new Error("offline"));
    await expect(lightWall(search)).rejects.toThrow("offline");
  });
});

describe("parseSaved", () => {
  it("returns [] for null, invalid JSON or a non-array", () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved("{oops")).toEqual([]);
    expect(parseSaved('{"id":1}')).toEqual([]);
  });

  it("round-trips valid artworks", () => {
    expect(parseSaved(JSON.stringify([art(1), art(2)]))).toEqual([art(1), art(2)]);
  });

  it("drops entries that fail validation, field by field", () => {
    const json = JSON.stringify([
      art(1),
      { ...art(2), id: "2" },
      { ...art(3), image: 5 },
      { ...art(4), width: -1 },
      { ...art(6), title: "" },
      { ...art(7), id: 7.5 },
      { ...art(8), image: "" },
      null,
      "x",
      art(5),
    ]);
    expect(parseSaved(json).map((a) => a.id)).toEqual([1, 5]);
  });

  it("drops duplicated ids", () => {
    expect(parseSaved(JSON.stringify([art(1), art(1)]))).toHaveLength(1);
  });
});

describe("toggleSaved", () => {
  it("adds an artwork that is not saved", () => {
    expect(toggleSaved([art(1)], art(2)).map((a) => a.id)).toEqual([1, 2]);
  });

  it("removes an artwork that is already saved, matching by id", () => {
    expect(toggleSaved([art(1), art(2)], { ...art(1), title: "other" })).toEqual([art(2)]);
  });

  it("does not mutate the input", () => {
    const saved = [art(1)];
    toggleSaved(saved, art(2));
    expect(saved).toHaveLength(1);
  });
});
