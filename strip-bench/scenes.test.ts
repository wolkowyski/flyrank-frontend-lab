import { describe, expect, it } from "vitest";
import type { StripSettings } from "./bledom";
import { deleteScene, parseScenes, readScenes, saveScene, STORAGE_KEY, writeScenes, type SavedScene } from "./scenes";

const glow: StripSettings = {
  mode: "breathing",
  color: [124, 58, 237],
  secondColor: [0, 90, 255],
  randomColors: false,
  speed: 45,
  brightness: 80,
};

const deskGlow: SavedScene[] = [{ name: "Desk glow", settings: glow }];

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

describe("saving a scene", () => {
  it("trims the name and adds the scene", () => {
    const result = saveScene([], "  Desk glow ", glow);
    expect(result).toEqual({ ok: true, name: "Desk glow", scenes: deskGlow });
  });

  it("asks for a name when it is empty or only spaces", () => {
    expect(saveScene([], "", glow)).toEqual({ ok: false, error: "Name the scene first" });
    expect(saveScene([], "   ", glow)).toEqual({ ok: false, error: "Name the scene first" });
  });

  it("rejects names over 30 characters", () => {
    expect(saveScene([], "a".repeat(30), glow).ok).toBe(true);
    expect(saveScene([], "a".repeat(31), glow)).toEqual({ ok: false, error: "Keep it under 30 characters" });
  });

  it("rejects a name that differs only in case or accents", () => {
    const error = { ok: false, error: "You already have a scene called Desk glow" };
    expect(saveScene(deskGlow, "desk GLOW", glow)).toEqual(error);
    expect(saveScene(deskGlow, "Désk glów", glow)).toEqual(error);
  });

  it("stops at 8 scenes", () => {
    let scenes: SavedScene[] = [];
    for (let i = 1; i <= 8; i++) {
      const result = saveScene(scenes, `Scene ${i}`, glow);
      if (!result.ok) throw new Error(result.error);
      scenes = result.scenes;
    }
    expect(saveScene(scenes, "Scene 9", glow)).toEqual({
      ok: false,
      error: "8 of 8 scenes saved. Delete one to save another",
    });
  });
});

describe("deleting a scene", () => {
  it("removes only that scene", () => {
    const scenes = [...deskGlow, { name: "Night", settings: { ...glow, mode: "off" as const } }];
    expect(deleteScene(scenes, "Desk glow").map((s) => s.name)).toEqual(["Night"]);
  });
});

describe("reading saved scenes", () => {
  it("drops invalid scenes and keeps the rest", () => {
    const raw = JSON.stringify([
      { name: "Desk glow", settings: glow },
      { name: "Bad mode", settings: { ...glow, mode: "rainbow" } },
      { name: "Bad color", settings: { ...glow, color: [256, 0, 0] } },
      { name: "Half color", settings: { ...glow, secondColor: [0, 1.5, 0] } },
      { name: "Too fast", settings: { ...glow, speed: 101 } },
      { name: "Too dark", settings: { ...glow, brightness: -1 } },
      { name: "No random flag", settings: { ...glow, randomColors: "no" } },
      { name: "", settings: glow },
      { name: "desk glow", settings: glow },
      "not a scene",
      { name: "Night", settings: { ...glow, mode: "off", extra: true } },
    ]);
    expect(parseScenes(raw)).toEqual([
      { name: "Desk glow", settings: glow },
      { name: "Night", settings: { ...glow, mode: "off" } },
    ]);
  });

  it("returns an empty list for unreadable JSON", () => {
    expect(parseScenes("{not json")).toEqual([]);
    expect(parseScenes('{"name":"Desk glow"}')).toEqual([]);
    expect(parseScenes(null)).toEqual([]);
  });

  it("reads from storage under the versioned key", () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(deskGlow) });
    expect(readScenes(storage)).toEqual({ scenes: deskGlow, persistent: true });
  });

  it("reads and writes under another key, so a second app keeps a list of its own", () => {
    const storage = memoryStorage();
    expect(writeScenes(storage, deskGlow, "other-app:scenes")).toBe(true);
    expect(Object.keys(storage.data)).toEqual(["other-app:scenes"]);
    expect(readScenes(storage, "other-app:scenes")).toEqual({ scenes: deskGlow, persistent: true });
    expect(readScenes(storage)).toEqual({ scenes: [], persistent: true });
  });

  it("works in memory when storage cannot be read", () => {
    const broken = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {},
    };
    expect(readScenes(broken)).toEqual({ scenes: [], persistent: false });
    expect(readScenes(null)).toEqual({ scenes: [], persistent: false });
  });
});

describe("writing scenes", () => {
  it("stores the list as JSON", () => {
    const storage = memoryStorage();
    expect(writeScenes(storage, deskGlow)).toBe(true);
    expect(parseScenes(storage.data[STORAGE_KEY] ?? null)).toEqual(deskGlow);
  });

  it("reports failure when storage throws on write", () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      },
    };
    expect(writeScenes(full, deskGlow)).toBe(false);
    expect(writeScenes(null, deskGlow)).toBe(false);
  });
});
