"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MAX_SCENES, SCENES_FULL } from "../../../strip-bench/scenes";
import { keepScene, sceneId, useSavedScenes } from "../lib/savedScenes";
import { sameScene, type Scene } from "../lib/scene";

export const OUTLINED = "min-h-11 rounded-lab border border-ink px-4 py-2 font-semibold hover:bg-paper-deep";
export const QUIET = "min-h-11 px-2 font-semibold text-graphite underline underline-offset-3 hover:text-ink";

/**
 * Saves a scene in one press. It asks for a name only when the scene's own cannot be used. What was
 * pressed gives way to something else each time, so the focus is handed over instead of falling to
 * the page; flushSync makes sure the next thing is already there.
 */
export function SaveScene({ scene }: { scene: Scene }) {
  const store = useSavedScenes();
  /** The name it went under, when this card had to give it another one. */
  const [savedAs, setSavedAs] = useState(scene.name);
  const [name, setName] = useState(scene.name);
  const [error, setError] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const ids = { field: useId(), message: useId() };

  const scenes = store?.scenes ?? [];
  // Asked of the list, so deleting it anywhere brings the button back.
  const saved = scenes.find((s) => sameScene(s, { ...scene, name: savedAs }));
  const full = scenes.length >= MAX_SCENES;

  function save(wanted: string) {
    const result = keepScene(wanted, scene.settings);
    flushSync(() => {
      setError(result.ok ? null : result.error);
      if (result.ok) setSavedAs(result.name);
    });
    (link.current ?? field.current)?.focus();
    if (!result.ok) field.current?.select();
  }

  if (saved) {
    const where = saved.name === scene.name ? "Saved" : `Saved as ${saved.name}`;
    return (
      <p className="flex min-h-11 flex-wrap items-center gap-x-1.5 text-(length:--step--1) font-semibold">
        <span id={ids.message}>
          {store?.persistent ? `${where}.` : `${where} for this visit: this browser isn’t keeping data.`}
        </span>
        <Link ref={link} href={`/scenes/${encodeURIComponent(sceneId(saved.name))}`} aria-describedby={ids.message}>
          See your scenes
        </Link>
      </p>
    );
  }

  if (error && !full) {
    return (
      <form
        aria-label={`Save ${scene.name}`}
        className="flex basis-full flex-col gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          save(name);
        }}
      >
        <label htmlFor={ids.field} className="text-(length:--step--1) font-semibold">
          Scene name
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            ref={field}
            id={ids.field}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            aria-invalid
            aria-describedby={ids.message}
            className="min-h-11 min-w-0 flex-1 rounded-lab border border-danger bg-surface px-3 py-2"
          />
          <button type="submit" className={OUTLINED}>
            Save
          </button>
          <button
            type="button"
            className={QUIET}
            onClick={() => {
              flushSync(() => {
                setError(null);
                setName(scene.name);
              });
              button.current?.focus();
            }}
          >
            Cancel
          </button>
        </div>
        <p id={ids.message} className="text-(length:--step--1) font-semibold text-danger">
          {error}
        </p>
      </form>
    );
  }

  return (
    <>
      <button ref={button} type="button" onClick={() => save(scene.name)} className={OUTLINED}>
        Save scene
      </button>
      {error && (
        <p role="alert" className="basis-full text-(length:--step--1)">
          {SCENES_FULL}. <Link href="/scenes">See your scenes</Link>
        </p>
      )}
    </>
  );
}
