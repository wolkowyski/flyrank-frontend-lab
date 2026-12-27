import { useSyncExternalStore } from "react";
import type { Scene } from "./scene";

/*
  The scene on the strip's preview. It outlives the designer screen: a saved scene is applied from
  /scenes, and the designer shows it. A reload turns the strip off.
*/
let applied: Scene | null = null;
const listeners = new Set<() => void>();

export function applyScene(scene: Scene) {
  applied = scene;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useAppliedScene = () =>
  useSyncExternalStore(
    subscribe,
    () => applied,
    () => null,
  );
