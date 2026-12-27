import { createRoot, extend, useFrame, useThree, type ReconcilerRoot, type RenderProps } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls as OrbitControlsImpl } from "three/addons/controls/OrbitControls.js";
import { colorAt, isAnimated, stepsPerSecond, stillPosition, type StripSettings } from "./bledom";
import { glide, LIMITS, positionOf, START, TARGET, viewAfterKey, viewFrom, type View } from "./orbit";

/*
  Everything here is built from boxes and planes in code: no model file to download. The strip is
  one InstancedMesh (60 LEDs, one draw call), and the glow on the wall is a single additive plane
  with a gradient texture drawn on a canvas at startup, which is far cheaper than real-time
  shadows or a bloom pass.
*/

// What the JSX below can create. R3F's <Canvas> registers all of three.js instead, and with it the
// bundler has to keep the whole library: 248 kB to download against 190.
extend({
  AmbientLight: THREE.AmbientLight,
  BoxGeometry: THREE.BoxGeometry,
  DirectionalLight: THREE.DirectionalLight,
  Group: THREE.Group,
  InstancedMesh: THREE.InstancedMesh,
  Mesh: THREE.Mesh,
  MeshBasicMaterial: THREE.MeshBasicMaterial,
  MeshStandardMaterial: THREE.MeshStandardMaterial,
  PlaneGeometry: THREE.PlaneGeometry,
  PointLight: THREE.PointLight,
  SphereGeometry: THREE.SphereGeometry,
});

const VIEW: RenderProps<HTMLCanvasElement> = {
  dpr: [1, 1.5],
  gl: { antialias: true, powerPreference: "low-power" },
  camera: { position: positionOf(START), fov: 40 },
  onCreated: ({ gl }) => gl.setClearColor("#0d1110"),
};

const MONITOR = { width: 1.6, height: 0.92, y: 0.88, z: -0.3 };
const LED_COUNT = 60;

export interface SceneProps {
  settings: StripSettings;
  /** Freeze the effect at one moment (reduced motion). The view can still be orbited. */
  still: boolean;
  /** Nobody is looking: the view is scrolled away. */
  paused: boolean;
  onFps?: (fps: number) => void;
  /** The text that says which keys move the view. */
  keysId: string;
  /** The view was asked for with a button that is gone by now: take the focus it left behind. */
  takesFocus: boolean;
}

export default function Scene({ settings, still, paused, onFps, keysId, takesFocus }: SceneProps) {
  // A picture that does not change is drawn once and again only when something moves it.
  const moving = isAnimated(settings) && !still;
  return (
    <Stage frameloop={paused ? "never" : moving || onFps ? "always" : "demand"} keysId={keysId} takesFocus={takesFocus}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 3, 2]} intensity={0.7} />
      <Room />
      <Strip settings={settings} still={still} onFps={onFps} />
      <Controls still={still} />
    </Stage>
  );
}

/** The canvas and its React Three Fiber root: the part of <Canvas> this scene needs. */
function Stage({
  frameloop,
  keysId,
  takesFocus,
  children,
}: Pick<SceneProps, "keysId" | "takesFocus"> & {
  frameloop: RenderProps<HTMLCanvasElement>["frameloop"];
  children: ReactNode;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const [size, setSize] = useState<DOMRectReadOnly | null>(null);
  const [error, setError] = useState<unknown>(null);
  // A renderer that cannot start fails in a promise; thrown here, the page's boundary gets it.
  if (error) throw error;

  // The canvas is made by hand, one per root: unmounting a root throws its context away, and
  // StrictMode's second mount would get a canvas that cannot draw.
  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const canvas = element.appendChild(document.createElement("canvas"));
    // Focusable, so the keys reach it. "application" tells a screen reader to let them through.
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "3D view of the desk");
    canvas.setAttribute("aria-describedby", keysId);
    // Only the focus nobody has: it may have moved on while the 3D engine was loading.
    if (takesFocus && document.activeElement === document.body) canvas.focus({ preventScroll: true });
    const created = createRoot(canvas);
    setRoot(created);
    const observer = new ResizeObserver(([entry]) => entry && setSize(entry.contentRect));
    observer.observe(element);
    return () => {
      observer.disconnect();
      created.unmount();
      canvas.remove();
    };
  }, [keysId, takesFocus]);

  useEffect(() => {
    if (!root || !size) return;
    const { width, height, top, left } = size;
    root
      .configure({ ...VIEW, frameloop, size: { width, height, top, left } })
      .then(() => root.render(children))
      .catch(setError);
  }, [root, size, frameloop, children]);

  return <div className="viewer-canvas" ref={holder} />;
}

/**
 * Orbit controls straight from three.js for the mouse and touch: drei wraps this same class, and
 * using it directly is a dozen lines and one dependency less. Its own keys only move the target
 * sideways, so the keyboard is orbit.ts, inside the same limits.
 */
function Controls({ still }: { still: boolean }) {
  const camera = useThree((state) => state.camera);
  const element = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<OrbitControlsImpl | null>(null);
  /** Where the keys are taking the camera, or null when they are not. */
  const goal = useRef<View | null>(null);

  useEffect(() => {
    const c = new OrbitControlsImpl(camera, element);
    c.target.set(...TARGET);
    c.enablePan = false;
    c.enableDamping = true;
    [c.minDistance, c.maxDistance] = LIMITS.distance;
    [c.minPolarAngle, c.maxPolarAngle] = LIMITS.polar;
    [c.minAzimuthAngle, c.maxAzimuthAngle] = LIMITS.azimuth;
    c.update();
    controls.current = c;
    const redraw = () => invalidate();
    c.addEventListener("change", redraw);
    // A drag or the wheel takes over from the keys.
    c.addEventListener("start", () => (goal.current = null));
    const onKeyDown = (event: KeyboardEvent) => {
      // With these the keys are the browser's: Alt+Left goes back, Ctrl and plus zooms the page.
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const next = viewAfterKey(goal.current ?? viewFrom(camera.position.toArray()), event.key);
      if (!next) return;
      event.preventDefault();
      goal.current = next;
      invalidate();
    };
    element.addEventListener("keydown", onKeyDown);
    // three.js rebuilds its state after a lost context, but nothing asks for a new frame.
    element.addEventListener("webglcontextrestored", redraw);
    return () => {
      element.removeEventListener("keydown", onKeyDown);
      element.removeEventListener("webglcontextrestored", redraw);
      c.dispose();
      controls.current = null;
    };
  }, [camera, element, invalidate]);

  useFrame((_, delta) => {
    if (goal.current) {
      // Most of the way in a tenth of a second; with reduced motion, all of it at once. Capped,
      // because a picture that was still may have drawn its last frame long ago.
      const share = still ? 1 : 1 - Math.exp(-18 * Math.min(delta, 0.05));
      const next = glide(viewFrom(camera.position.toArray()), goal.current, share);
      camera.position.set(...positionOf(next));
      if (next === goal.current) goal.current = null;
      else invalidate();
    }
    // Damping needs an update every frame to glide to a stop.
    controls.current?.update();
  });
  return null;
}

function Room() {
  return (
    <group>
      {/* wall */}
      <mesh position={[0, 1.2, -0.75]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#2a312e" roughness={0.95} />
      </mesh>
      {/* desk */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[3.2, 0.06, 1.3]} />
        <meshStandardMaterial color="#4f4036" roughness={0.7} />
      </mesh>
      {/* monitor: stand, neck and panel */}
      <mesh position={[0, 0.045, MONITOR.z]}>
        <boxGeometry args={[0.5, 0.03, 0.28]} />
        <meshStandardMaterial color="#202426" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.25, MONITOR.z - 0.06]}>
        <boxGeometry args={[0.08, 0.42, 0.04]} />
        <meshStandardMaterial color="#202426" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, MONITOR.y, MONITOR.z]}>
        <boxGeometry args={[MONITOR.width, MONITOR.height, 0.05]} />
        <meshStandardMaterial color="#141718" roughness={0.4} />
      </mesh>
      <mesh position={[0, MONITOR.y, MONITOR.z + 0.026]}>
        <planeGeometry args={[MONITOR.width - 0.05, MONITOR.height - 0.05]} />
        <meshStandardMaterial color="#0a0d10" emissive="#1a2433" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
      {/* keyboard and mouse, so the scale reads as a desk */}
      <mesh position={[-0.12, 0.045, 0.22]}>
        <boxGeometry args={[0.9, 0.03, 0.3]} />
        <meshStandardMaterial color="#26292b" roughness={0.6} />
      </mesh>
      <mesh position={[0.55, 0.045, 0.24]} scale={[1, 0.6, 1.5]}>
        <sphereGeometry args={[0.05, 20, 12]} />
        <meshStandardMaterial color="#26292b" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** LED positions around the back of the monitor, inset from its edges. */
function ledLayout(): THREE.Matrix4[] {
  const w = MONITOR.width - 0.16;
  const h = MONITOR.height - 0.16;
  const perimeter = 2 * (w + h);
  const z = MONITOR.z - 0.03;
  const matrices: THREE.Matrix4[] = [];
  for (let i = 0; i < LED_COUNT; i++) {
    let d = (i / LED_COUNT) * perimeter;
    let x: number;
    let y: number;
    let vertical = false;
    if (d < w) {
      x = -w / 2 + d;
      y = h / 2;
    } else if ((d -= w) < h) {
      x = w / 2;
      y = h / 2 - d;
      vertical = true;
    } else if ((d -= h) < w) {
      x = w / 2 - d;
      y = -h / 2;
    } else {
      d -= w;
      x = -w / 2;
      y = -h / 2 + d;
      vertical = true;
    }
    const m = new THREE.Matrix4().makeRotationZ(vertical ? Math.PI / 2 : 0);
    m.setPosition(x, MONITOR.y + y, z);
    matrices.push(m);
  }
  return matrices;
}

function glowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.45)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Strip({ settings, still, onFps }: Pick<SceneProps, "settings" | "still" | "onFps">) {
  const leds = useRef<THREE.InstancedMesh>(null);
  const ledMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const glowMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const matrices = useMemo(() => ledLayout(), []);
  const texture = useMemo(() => glowTexture(), []);
  const position = useRef(0);
  const fps = useRef({ frames: 0, elapsed: 0 });
  const invalidate = useThree((state) => state.invalidate);

  // This renders when a setting changes, and the settings only reach the materials inside
  // useFrame: ask for a frame, or a still picture would keep the old ones.
  useEffect(() => invalidate());

  useLayoutEffect(() => {
    matrices.forEach((m, i) => leds.current?.setMatrixAt(i, m));
    if (leds.current) leds.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  useLayoutEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    // Capped, so coming back to the tab does not skip ahead.
    position.current += Math.min(delta, 0.1) * stepsPerSecond(settings);
    const [r, g, b] = colorAt(settings, still ? stillPosition(settings) : position.current);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // An unlit LED is not black: it is a small grey bead.
    ledMaterial.current?.color.setRGB(Math.max(r, 0.06), Math.max(g, 0.06), Math.max(b, 0.06));
    glowMaterial.current?.color.setRGB(r * 1.3, g * 1.3, b * 1.3);
    if (light.current) {
      light.current.color.setRGB(r || 0.0001, g || 0.0001, b || 0.0001);
      light.current.intensity = 6 * Math.max(r, g, b) + 2 * lum;
    }

    if (onFps) {
      fps.current.frames++;
      fps.current.elapsed += delta;
      if (fps.current.elapsed >= 0.5) {
        onFps(fps.current.frames / fps.current.elapsed);
        fps.current = { frames: 0, elapsed: 0 };
      }
    }
  });

  return (
    <group>
      <instancedMesh ref={leds} args={[undefined, undefined, LED_COUNT]}>
        <boxGeometry args={[0.03, 0.014, 0.01]} />
        <meshBasicMaterial ref={ledMaterial} toneMapped={false} />
      </instancedMesh>
      <mesh position={[0, MONITOR.y, -0.745]}>
        <planeGeometry args={[3.8, 2.6]} />
        <meshBasicMaterial
          ref={glowMaterial}
          map={texture}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <pointLight ref={light} position={[0, MONITOR.y, -0.55]} distance={4} decay={2} />
    </group>
  );
}
