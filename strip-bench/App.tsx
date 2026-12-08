import { lazy, Suspense, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { framesFor, MODES, nearestPreset, PRESETS, toHex, type RGB, type StripSettings } from "./bledom";
import { chooseLoadPolicy, readDeviceHints } from "./loadPolicy";
import { Poster } from "./Poster";
import { readScenes, removeScene, sameName, upsertScene, writeScenes, type SavedScene } from "./scenes";

// three.js and React Three Fiber live in their own chunk, fetched only when the view loads.
const Scene = lazy(() => import("./Scene"));

const toHexColor = ([r, g, b]: RGB) => `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const fromHexColor = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** The color the drawing uses: what the strip shows at its brightest moment. */
function posterColor(s: StripSettings): string {
  switch (s.mode) {
    case "off":
      return "#000000";
    case "direct":
    case "crossFade":
      return toHexColor(s.color);
    case "breathing":
    case "flashing":
      return toHexColor(s.randomColors ? PRESETS[0]!.rgb : PRESETS[nearestPreset(s.color)]!.rgb);
    default:
      return toHexColor(PRESETS[0]!.rgb);
  }
}

const initial: StripSettings = {
  mode: "breathing",
  color: [124, 58, 237],
  secondColor: [0, 90, 255],
  randomColors: false,
  speed: 45,
  brightness: 80,
};

export function App() {
  const [settings, setSettings] = useState<StripSettings>(initial);
  // Read once on first render: the page is client-only, so there is nothing to hydrate.
  const [hints] = useState(readDeviceHints);
  const policy = chooseLoadPolicy(hints);
  const reducedMotion = hints.reducedMotion;
  const [requested, setRequested] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [showFps, setShowFps] = useState(false);
  const fpsText = useRef<HTMLSpanElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const ids = {
    color: useId(),
    second: useId(),
    speed: useId(),
    brightness: useId(),
    caption: useId(),
    scenes: useId(),
    sceneName: useId(),
  };
  const [scenes, setScenes] = useState(readScenes);
  const [sceneStatus, setSceneStatus] = useState("");
  // Uncontrolled on purpose: keeping the name in state would re-render the 3D scene on every keystroke.
  const sceneNameInput = useRef<HTMLInputElement>(null);

  const storeScenes = (next: SavedScene[], message: string) => {
    setScenes(next);
    const kept = writeScenes(next);
    setSceneStatus(
      kept ? message : `${message} This browser is not keeping site data, so it lasts until you close the page.`,
    );
  };
  const saveScene = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = sceneNameInput.current?.value.trim();
    if (!name) return;
    const replaced = scenes.some((s) => sameName(s.name, name));
    storeScenes(upsertScene(scenes, name, settings), `${replaced ? "Updated" : "Saved"} “${name}”.`);
    e.currentTarget.reset();
  };
  const deleteScene = (name: string) => {
    storeScenes(removeScene(scenes, name), `Deleted “${name}”.`);
    // The button that had focus is gone; put focus somewhere useful instead of the page body.
    sceneNameInput.current?.focus();
  };

  // Lazy-load: the 3D chunk is requested only once the viewer is about to scroll into view.
  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const load3d = policy !== "unsupported" && nearViewport && (policy === "auto" || requested);
  const mode = MODES.find((m) => m.value === settings.mode)!;
  const frames = framesFor(settings);
  const snapsToPreset = (settings.mode === "breathing" || settings.mode === "flashing") && !settings.randomColors;
  const preset = PRESETS[nearestPreset(settings.color)]!;
  const set = (patch: Partial<StripSettings>) => setSettings((s) => ({ ...s, ...patch }));

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="lab-bar">
        <span className="lab-node">Frontend lab, week 7</span>
        <a href="../">All five pieces</a>
      </header>

      <main id="main" className="page">
        <div className="intro">
          <h1>Strip bench</h1>
          <p>
            The Bluetooth LED strip behind my monitor, rebuilt in 3D. I wrote an OpenRGB driver for these strips; this
            page runs the same protocol code, ported to TypeScript, so every setting below shows the exact bytes the
            driver would send to the strip.
          </p>
        </div>

        <div className="bench">
          <div className="viewer" ref={viewer}>
            {/* The picture is one image to assistive tech; the notes and buttons stay outside it. */}
            <figure className="viewer-picture" aria-labelledby={ids.caption}>
              <figcaption id={ids.caption} className="visually-hidden">
                A monitor on a desk with an LED strip behind it, set to {mode.label.toLowerCase()}.
              </figcaption>
              <Poster glow={posterColor(settings)} />
              {load3d ? (
                <Suspense fallback={null}>
                  <div className="viewer-canvas">
                    <Scene
                      settings={settings}
                      still={reducedMotion}
                      onFps={
                        showFps
                          ? (fps) => {
                              if (fpsText.current) fpsText.current.textContent = `${Math.round(fps)} fps`;
                            }
                          : undefined
                      }
                    />
                  </div>
                </Suspense>
              ) : null}
            </figure>
            {load3d ? null : policy === "unsupported" ? (
              <p className="viewer-note">This browser has no WebGL, so here is a drawing of the bench instead.</p>
            ) : policy === "ask" ? (
              <div className="viewer-note">
                <p>
                  {reducedMotion
                    ? "Reduced motion is on, so the 3D view waits for you. It loads about 250 kB and the effects hold still."
                    : "Your device asked to save data, so the 3D view waits for you. It loads about 250 kB."}
                </p>
                <button type="button" className="load-button" onClick={() => setRequested(true)}>
                  Load the 3D view
                </button>
              </div>
            ) : null}
            {showFps && load3d ? (
              <span className="fps" ref={fpsText} aria-live="off">
                measuring…
              </span>
            ) : null}
          </div>

          <div className="side">
            <form className="controls" onSubmit={(e) => e.preventDefault()} aria-label="Strip settings">
              <fieldset className="modes">
                <legend>Effect</legend>
                {MODES.map((m) => (
                  <label key={m.value}>
                    <input
                      type="radio"
                      name="mode"
                      value={m.value}
                      checked={settings.mode === m.value}
                      onChange={() => set({ mode: m.value })}
                    />
                    {m.label}
                  </label>
                ))}
              </fieldset>

              {mode.usesColor ? (
                <div className="color-row">
                  <div className="field">
                    <label htmlFor={ids.color}>{settings.mode === "crossFade" ? "First color" : "Color"}</label>
                    <input
                      id={ids.color}
                      type="color"
                      value={toHexColor(settings.color)}
                      disabled={settings.randomColors}
                      onChange={(e) => set({ color: fromHexColor(e.target.value) })}
                    />
                  </div>
                  {settings.mode === "crossFade" ? (
                    <div className="field">
                      <label htmlFor={ids.second}>Second color</label>
                      <input
                        id={ids.second}
                        type="color"
                        value={toHexColor(settings.secondColor)}
                        disabled={settings.randomColors}
                        onChange={(e) => set({ secondColor: fromHexColor(e.target.value) })}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              {mode.canRandomize ? (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={settings.randomColors}
                    onChange={(e) => set({ randomColors: e.target.checked })}
                  />
                  Cycle the strip's built-in colors
                </label>
              ) : null}

              {snapsToPreset ? (
                <p className="hint">
                  This effect runs inside the strip, which only knows seven colors. Yours becomes{" "}
                  <strong>{preset.name}</strong>.
                </p>
              ) : null}
              {settings.mode === "crossFade" && !settings.randomColors ? (
                <p className="hint">
                  The strip only fades between red, green and blue, so each color snaps to its strongest channel.
                </p>
              ) : null}
              {settings.mode === "flashing" ? (
                <p className="hint">
                  The preview flashes at most 2.5 times a second, whatever the speed, to stay under the WCAG limit of
                  three.
                </p>
              ) : null}

              <div className="field">
                <label htmlFor={ids.speed}>
                  Speed <output htmlFor={ids.speed}>{settings.speed}</output>
                </label>
                <input
                  id={ids.speed}
                  type="range"
                  min={0}
                  max={100}
                  value={settings.speed}
                  disabled={settings.mode === "direct" || settings.mode === "off"}
                  onChange={(e) => set({ speed: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor={ids.brightness}>
                  Brightness <output htmlFor={ids.brightness}>{settings.brightness}</output>
                </label>
                <input
                  id={ids.brightness}
                  type="range"
                  min={0}
                  max={100}
                  value={settings.brightness}
                  disabled={settings.mode === "off"}
                  onChange={(e) => set({ brightness: Number(e.target.value) })}
                />
              </div>
              <label className="check">
                <input type="checkbox" checked={showFps} onChange={(e) => setShowFps(e.target.checked)} />
                Show frame rate
              </label>
            </form>

            <section className="scenes" aria-labelledby={ids.scenes}>
              <h2 id={ids.scenes}>Saved scenes</h2>
              <form className="field scene-save" onSubmit={saveScene}>
                <label htmlFor={ids.sceneName}>Name this setup</label>
                <div className="scene-save-row">
                  <input
                    id={ids.sceneName}
                    ref={sceneNameInput}
                    type="text"
                    required
                    maxLength={40}
                    autoComplete="off"
                  />
                  <button type="submit">Save scene</button>
                </div>
              </form>
              {scenes.length > 0 ? (
                <ul className="scene-list">
                  {scenes.map((scene) => (
                    <li key={scene.name}>
                      <button
                        type="button"
                        className="scene-load"
                        onClick={() => {
                          setSettings(scene.settings);
                          setSceneStatus(`Loaded “${scene.name}”.`);
                        }}
                      >
                        <span
                          className="swatch"
                          style={{ background: posterColor(scene.settings) }}
                          aria-hidden="true"
                        />
                        <span className="visually-hidden">Load </span>
                        {scene.name}
                      </button>
                      <button type="button" className="scene-delete" onClick={() => deleteScene(scene.name)}>
                        Delete<span className="visually-hidden"> {scene.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">Saved scenes stay in this browser, so you can come back to a setup later.</p>
              )}
              <output className="scene-status">{sceneStatus}</output>
            </section>
          </div>
          <section className="frames" aria-labelledby="frames-title">
            <h2 id="frames-title">Frames the driver sends</h2>
            <p>
              Nine bytes each, written to the strip's FFF3 characteristic over Bluetooth Low Energy. Change a setting
              and the list updates.
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Command</th>
                  <th scope="col">Bytes</th>
                </tr>
              </thead>
              <tbody>
                {frames.map((f) => (
                  <tr key={f.label}>
                    <td>{f.label}</td>
                    <td>
                      <code>{toHex(f.bytes)}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </>
  );
}
