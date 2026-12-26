import { useEffect, useId, useRef, useState } from "react";
import type { StripSettings } from "./bledom";
import {
  browserStorage,
  deleteScene,
  MAX_SCENES,
  readScenes,
  saveScene,
  SCENES_FULL,
  STORAGE_KEY,
  writeScenes,
  type SavedScene,
} from "./scenes";

interface ScenePanelProps {
  settings: StripSettings;
  onLoad: (settings: StripSettings) => void;
}

export function ScenePanel({ settings, onLoad }: ScenePanelProps) {
  const [store, setStore] = useState(() => readScenes(browserStorage()));
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const ids = { field: useId(), error: useId(), full: useId() };
  const full = store.scenes.length >= MAX_SCENES;

  // The list always lives in memory; persistent only says whether the last write reached storage.
  const update = (scenes: SavedScene[]) => setStore({ scenes, persistent: writeScenes(browserStorage(), scenes) });

  // Another tab saved or deleted: take its list, or the next save here would erase its changes.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setStore(readScenes(browserStorage()));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function save() {
    const result = saveScene(store.scenes, name, settings);
    if (!result.ok) {
      setError(result.error);
      setStatus("");
      field.current?.focus();
      return;
    }
    update(result.scenes);
    setName("");
    setError("");
    setStatus(`Saved ${result.name}`);
  }

  return (
    <div className="scenes">
      <form
        aria-label="Save scene"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="field">
          <label htmlFor={ids.field}>Scene name</label>
          <input
            id={ids.field}
            ref={field}
            type="text"
            autoComplete="off"
            value={name}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? ids.error : undefined}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
          {error ? (
            <p id={ids.error} className="scene-error">
              {error}
            </p>
          ) : null}
        </div>
        <button type="submit" className="scene-button" disabled={full} aria-describedby={full ? ids.full : undefined}>
          Save scene
        </button>
        {full ? (
          <p id={ids.full} className="hint">
            {SCENES_FULL}
          </p>
        ) : null}
      </form>

      <output className="scene-status" aria-live="polite">
        {status}
      </output>
      {store.persistent ? null : (
        <p className="hint">This browser isn't keeping data for this page, so scenes won't be saved between visits.</p>
      )}

      {store.scenes.length ? (
        <ul className="scene-list" aria-label="Saved scenes">
          {store.scenes.map((scene) => (
            <li key={scene.name}>
              <span className="scene-name">{scene.name}</span>
              <button
                type="button"
                className="scene-button"
                aria-label={`Load ${scene.name}`}
                onClick={() => onLoad(scene.settings)}
              >
                Load
              </button>
              <button
                type="button"
                className="scene-button quiet"
                aria-label={`Delete ${scene.name}`}
                onClick={() => {
                  update(deleteScene(store.scenes, scene.name));
                  // The pressed button is gone; keep focus in the panel instead of dropping it to the page.
                  field.current?.focus();
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
