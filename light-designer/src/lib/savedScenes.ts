/*
  The scenes you kept, in this browser. The rules (names, the limit of 8, distrust of whatever is
  stored) are the strip bench's; this adds a list of its own, shared by every screen of the app.
*/
import { useSyncExternalStore } from "react";
import type { StripSettings } from "../../../strip-bench/bledom";
import {
  browserStorage,
  deleteScene,
  nameKey,
  readScenes,
  saveScene,
  writeScenes,
  type SavedScene,
} from "../../../strip-bench/scenes";

export const STORAGE_KEY = "light-designer:scenes:v1";

/** persistent says whether the last write reached the browser's storage. */
export type SavedScenes = { scenes: SavedScene[]; persistent: boolean };

let current: SavedScenes | null = null;
const listeners = new Set<() => void>();

const read = () => (current ??= readScenes(browserStorage(), STORAGE_KEY));

function set(next: SavedScenes | null) {
  current = next;
  for (const listener of listeners) listener();
}

const write = (scenes: SavedScene[]) => set({ scenes, persistent: writeScenes(browserStorage(), scenes, STORAGE_KEY) });

// Another tab saved or deleted: take its list, or the next save here would erase its changes.
function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) set(null);
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    // Nobody was listening to the other tabs until now. A list that never reached the storage is
    // only here, so that one stays.
    if (current?.persistent) current = null;
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Null on the server and while the page wakes up: only the browser knows the list. */
export const useSavedScenes = () => useSyncExternalStore(subscribe, read, () => null);

/** A scene's address, /scenes/<id>: its name in lowercase, with dashes. */
export function sceneId(name: string): string {
  const key = nameKey(name.trim());
  // Letters, marks and digits of any script; a name with none of them ("✨") is its own address.
  return key.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || key;
}

export function keepScene(
  rawName: string,
  settings: StripSettings,
): { ok: true; name: string } | { ok: false; error: string } {
  const { scenes } = read();
  const result = saveScene(scenes, rawName, settings);
  if (!result.ok) return result;
  // "Sunset 1" and "Sunset-1" are two names but one address, and the second would be unreachable.
  const twin = scenes.find(({ name }) => sceneId(name) === sceneId(result.name));
  if (twin) return { ok: false, error: `You already have a scene called ${twin.name}` };
  write(result.scenes);
  return { ok: true, name: result.name };
}

export const removeScene = (name: string) => write(deleteScene(read().scenes, name));
