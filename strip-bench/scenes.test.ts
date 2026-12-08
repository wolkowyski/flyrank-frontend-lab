import { describe, expect, it } from "vitest";
import type { StripSettings } from "./bledom";
import { parseScenes, removeScene, upsertScene, type SavedScene } from "./scenes";

const breathing: StripSettings = {
  mode: "breathing",
  color: [124, 58, 237],
  secondColor: [0, 90, 255],
  randomColors: false,
  speed: 45,
  brightness: 80,
};
const direct: StripSettings = { ...breathing, mode: "direct", color: [255, 120, 0], brightness: 30 };

describe("parseScenes", () => {
  it("reads back what upsertScene stored", () => {
    const scenes = upsertScene(upsertScene([], "Evening", breathing), "Work", direct);
    expect(parseScenes(JSON.stringify(scenes))).toEqual(scenes);
  });

  it("returns an empty list for nothing stored, broken JSON or a non-list", () => {
    expect(parseScenes(null)).toEqual([]);
    expect(parseScenes("{not json")).toEqual([]);
    expect(parseScenes('{"name":"Evening"}')).toEqual([]);
  });

  it("drops entries it cannot trust and keeps the rest", () => {
    const stored = [
      { name: "Evening", settings: breathing },
      { name: "", settings: breathing },
      { name: "Unknown mode", settings: { ...breathing, mode: "rainbow" } },
      { name: "Bad color", settings: { ...breathing, color: [300, 0, 0] } },
      { name: "Short color", settings: { ...breathing, secondColor: [0, 0] } },
      { name: "Too bright", settings: { ...breathing, brightness: 101 } },
      { name: "No speed", settings: { ...breathing, speed: undefined } },
      { name: "Random as text", settings: { ...breathing, randomColors: "yes" } },
      "Work",
      null,
    ];
    expect(parseScenes(JSON.stringify(stored))).toEqual([{ name: "Evening", settings: breathing }]);
  });
});

describe("upsertScene", () => {
  it("adds a new scene at the end", () => {
    const scenes = upsertScene([{ name: "Evening", settings: breathing }], "Work", direct);
    expect(scenes.map((s) => s.name)).toEqual(["Evening", "Work"]);
  });

  it("replaces a scene with the same name, ignoring case, and keeps its place", () => {
    const scenes: SavedScene[] = [
      { name: "Evening", settings: breathing },
      { name: "Work", settings: breathing },
    ];
    const updated = upsertScene(scenes, "evening", direct);
    expect(updated).toEqual([
      { name: "evening", settings: direct },
      { name: "Work", settings: breathing },
    ]);
    expect(scenes[0]!.settings).toBe(breathing);
  });
});

describe("removeScene", () => {
  it("removes only the named scene, matching names the way upsertScene does", () => {
    const scenes: SavedScene[] = [
      { name: "Evening", settings: breathing },
      { name: "Work", settings: direct },
    ];
    expect(removeScene(scenes, "evening")).toEqual([{ name: "Work", settings: direct }]);
  });
});
