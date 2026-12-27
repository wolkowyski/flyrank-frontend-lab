/*
  Saved scenes: named copies of StripSettings, kept in localStorage. Pure functions, so the
  rules can be tested without a DOM; the storage is passed in.
*/
import { BRIGHTNESS_MAX, MODES, SPEED_MAX, type RGB, type StripSettings } from "./bledom";

export const STORAGE_KEY = "strip-bench:scenes:v1";
export const MAX_SCENES = 8;
const NAME_MAX = 30;
export const SCENES_FULL = `${MAX_SCENES} of ${MAX_SCENES} scenes saved. Delete one to save another`;

export interface SavedScene {
  name: string;
  settings: StripSettings;
}

type SceneStorage = Pick<Storage, "getItem" | "setItem">;

// "Désk Glow" and "desk glow" are the same scene to a person, so they compare equal.
export const nameKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

export function saveScene(
  scenes: SavedScene[],
  rawName: string,
  settings: StripSettings,
): { ok: true; scenes: SavedScene[]; name: string } | { ok: false; error: string } {
  const name = rawName.trim();
  if (scenes.length >= MAX_SCENES) return { ok: false, error: SCENES_FULL };
  if (!name) return { ok: false, error: "Name the scene first" };
  if (name.length > NAME_MAX) return { ok: false, error: `Keep it under ${NAME_MAX} characters` };
  const wanted = nameKey(name);
  const twin = scenes.find((s) => nameKey(s.name) === wanted);
  if (twin) return { ok: false, error: `You already have a scene called ${twin.name}` };
  return { ok: true, name, scenes: [...scenes, { name, settings }] };
}

export const deleteScene = (scenes: SavedScene[], name: string) => scenes.filter((s) => s.name !== name);

// ---- Reading what was stored: anything could be in there, so every field is checked ----------

const fields = (value: unknown) =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
const isColor = (value: unknown): value is RGB =>
  Array.isArray(value) && value.length === 3 && value.every((c) => Number.isInteger(c) && c >= 0 && c <= 255);
const inRange = (value: unknown, max: number): value is number =>
  typeof value === "number" && value >= 0 && value <= max;

function toSettings(value: unknown): StripSettings | null {
  const s = fields(value);
  const mode = MODES.find((m) => m.value === s.mode)?.value;
  if (
    !mode ||
    !isColor(s.color) ||
    !isColor(s.secondColor) ||
    typeof s.randomColors !== "boolean" ||
    !inRange(s.speed, SPEED_MAX) ||
    !inRange(s.brightness, BRIGHTNESS_MAX)
  ) {
    return null;
  }
  return {
    mode,
    color: s.color,
    secondColor: s.secondColor,
    randomColors: s.randomColors,
    speed: s.speed,
    brightness: s.brightness,
  };
}

/** Valid scenes from the stored JSON. Names go through saveScene, so the same rules apply. */
export function parseScenes(raw: string | null): SavedScene[] {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  let scenes: SavedScene[] = [];
  for (const entry of data) {
    const { name, settings } = fields(entry);
    const valid = toSettings(settings);
    const result = typeof name === "string" && valid ? saveScene(scenes, name, valid) : null;
    if (result?.ok) scenes = result.scenes;
  }
  return scenes;
}

/**
 * persistent is false when storage is missing or throws (private mode, blocked site data).
 * The light designer keeps a list of its own under another key.
 */
export function readScenes(
  storage: SceneStorage | null,
  storageKey = STORAGE_KEY,
): { scenes: SavedScene[]; persistent: boolean } {
  if (!storage) return { scenes: [], persistent: false };
  try {
    return { scenes: parseScenes(storage.getItem(storageKey)), persistent: true };
  } catch {
    return { scenes: [], persistent: false };
  }
}

/** False when the write failed, for example with a full quota. */
export function writeScenes(storage: SceneStorage | null, scenes: SavedScene[], storageKey = STORAGE_KEY): boolean {
  if (!storage) return false;
  try {
    storage.setItem(storageKey, JSON.stringify(scenes));
    return true;
  } catch {
    return false;
  }
}

/** Even reading window.localStorage can throw when the browser blocks site data. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
