/*
  Saved scenes: named copies of the strip settings, kept in localStorage so they survive a
  reload. Storage is read as untrusted input (an older version of the page, another tab or a
  hand edit can leave anything there), so every entry is checked and bad ones are dropped.
*/

import { isStripSettings, type StripSettings } from "./bledom";

export interface SavedScene {
  name: string;
  settings: StripSettings;
}

const STORAGE_KEY = "strip-bench:scenes";

function isScene(value: unknown): value is SavedScene {
  if (typeof value !== "object" || value === null) return false;
  const { name, settings } = value as Partial<Record<keyof SavedScene, unknown>>;
  return typeof name === "string" && name.trim() !== "" && isStripSettings(settings);
}

/** One scene per name, ignoring case, so "Desk" and "desk" do not sit side by side. */
export const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function parseScenes(raw: string | null): SavedScene[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isScene) : [];
  } catch {
    return [];
  }
}

/** Adds the scene at the end, or replaces the one with the same name in place. */
export function upsertScene(scenes: SavedScene[], name: string, settings: StripSettings): SavedScene[] {
  const index = scenes.findIndex((s) => sameName(s.name, name));
  return index === -1 ? [...scenes, { name, settings }] : scenes.with(index, { name, settings });
}

export const removeScene = (scenes: SavedScene[], name: string) => scenes.filter((s) => !sameName(s.name, name));

// localStorage throws when storage is blocked and on quota errors; the page keeps working without it.
export function readScenes(): SavedScene[] {
  try {
    return parseScenes(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Returns false when the scenes could not be stored and only last until the page closes. */
export function writeScenes(scenes: SavedScene[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes));
    return true;
  } catch {
    return false;
  }
}
