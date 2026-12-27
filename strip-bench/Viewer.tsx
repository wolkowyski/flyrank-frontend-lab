import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MODES, nearestPreset, PRESETS, toHexColor, type StripSettings } from "./bledom";
import { chooseLoadPolicy, readDeviceHints, REDUCED_MOTION } from "./loadPolicy";
import { Poster } from "./Poster";

// three.js and React Three Fiber live in their own chunk, fetched only when the view loads.
const Scene = lazy(() => import("./Scene"));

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

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface ViewerProps {
  settings: StripSettings;
  showFps: boolean;
}

/** The picture of the bench: a drawing first, then the 3D view when the device should have it. */
export function Viewer({ settings, showFps }: ViewerProps) {
  // Read once on first render: the page is client-only, so there is nothing to hydrate.
  const [hints] = useState(readDeviceHints);
  const policy = chooseLoadPolicy(hints);
  // Loading is decided once, but the effect follows the setting while the page is open.
  const still = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(REDUCED_MOTION).matches);
  const [requested, setRequested] = useState(policy === "auto");
  const [seen, setSeen] = useState(false);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const fpsText = useRef<HTMLSpanElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const captionId = useId();
  const keysId = useId();

  // The 3D chunk is requested only once the viewer is about to scroll into view, and the scene
  // draws only while it is around there.
  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isNear = entry?.isIntersecting ?? false;
        setNear(isNear);
        if (isNear) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const showRate = useCallback((fps: number) => {
    if (fpsText.current) fpsText.current.textContent = `${Math.round(fps)} fps`;
  }, []);

  const load3d = policy !== "unsupported" && !failed && seen && requested;
  const mode = MODES.find((m) => m.value === settings.mode)!;

  return (
    <div className="viewer" ref={viewer}>
      {/* The picture is one figure to assistive tech; the notes and buttons stay outside it. */}
      <figure className="viewer-picture" aria-labelledby={captionId}>
        <figcaption id={captionId} className="visually-hidden">
          A monitor on a desk with an LED strip behind it, set to {mode.label.toLowerCase()}.
        </figcaption>
        <Poster glow={posterColor(settings)} />
        {load3d ? (
          <SceneBoundary onError={() => setFailed(true)}>
            <Suspense fallback={null}>
              <Scene
                settings={settings}
                still={still}
                paused={!near}
                onFps={showFps ? showRate : undefined}
                keysId={keysId}
                takesFocus={policy === "ask"}
              />
            </Suspense>
          </SceneBoundary>
        ) : null}
      </figure>
      {load3d ? (
        <p id={keysId} className="viewer-keys">
          Arrow keys turn the view, + and − move closer and away, Home brings it back.
        </p>
      ) : null}
      {policy === "unsupported" ? (
        <p className="viewer-note">This browser has no WebGL, so here is a drawing of the bench instead.</p>
      ) : failed ? (
        <p className="viewer-note" role="alert">
          The 3D view did not load, so here is a drawing of the bench instead. Reload the page to try again.
        </p>
      ) : !requested ? (
        <div className="viewer-note">
          <p>
            {hints.reducedMotion
              ? "Reduced motion is on, so the 3D view waits for you. It loads about 190 kB and the effects hold still."
              : "Your device asked to save data, so the 3D view waits for you. It loads about 190 kB."}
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
  );
}

/**
 * Keeps a 3D view that cannot download or start from taking the whole page with it: the controls
 * and the frames table work without it. React only offers this as a class.
 */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    this.props.onError();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
