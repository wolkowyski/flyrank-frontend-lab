/*
  Where the camera of the 3D view is and how the keyboard moves it. Pure, so the keys and the limits
  are tested without WebGL; Scene.tsx hands the same limits to the mouse and touch controls.
*/

export type Point = [x: number, y: number, z: number];

/** Around the monitor: azimuth to the sides, polar from straight above (0) down to the desk's level. */
export interface View {
  azimuth: number;
  polar: number;
  distance: number;
}

/** What the camera looks at and turns around. */
export const TARGET: Point = [0, 0.72, -0.3];

/** Inside these the desk is always in the picture. Radians, and the scene's own units. */
export const LIMITS = {
  azimuth: [-1.15, 1.15],
  polar: [0.55, 1.52],
  distance: [1.5, 4],
} as const;

export function viewFrom([x, y, z]: Point): View {
  const [dx, dy, dz] = [x - TARGET[0], y - TARGET[1], z - TARGET[2]];
  const distance = Math.hypot(dx, dy, dz);
  return { azimuth: Math.atan2(dx, dz), polar: Math.acos(dy / distance), distance };
}

export function positionOf({ azimuth, polar, distance }: View): Point {
  const across = distance * Math.sin(polar);
  return [
    TARGET[0] + across * Math.sin(azimuth),
    TARGET[1] + distance * Math.cos(polar),
    TARGET[2] + across * Math.cos(azimuth),
  ];
}

export const START = viewFrom([0.9, 1.3, 2.5]);

/** About 8 degrees per press, so a held key goes from side to side in half a second. */
const TURN = 0.14;
const ZOOM = 0.88;

const clamp = (value: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, value));

/** The view after a key, or null when the key is not one of the view's and belongs to the page. */
export function viewAfterKey(view: View, key: string): View | null {
  const turn = (by: number) => ({ ...view, azimuth: clamp(view.azimuth + by, LIMITS.azimuth) });
  const tilt = (by: number) => ({ ...view, polar: clamp(view.polar + by, LIMITS.polar) });
  const zoom = (by: number) => ({ ...view, distance: clamp(view.distance * by, LIMITS.distance) });
  switch (key) {
    case "ArrowLeft":
      return turn(-TURN);
    case "ArrowRight":
      return turn(TURN);
    case "ArrowUp":
      return tilt(-TURN);
    case "ArrowDown":
      return tilt(TURN);
    case "+":
    case "=":
      return zoom(ZOOM);
    case "-":
    case "_":
      return zoom(1 / ZOOM);
    case "Home":
      return START;
    default:
      return null;
  }
}

/** Close enough that the rest of the way would not move a pixel. */
const ARRIVED = 0.0005;

/** Covers a share of the way to a view. Returns the goal itself once it is there. */
export function glide(view: View, goal: View, share: number): View {
  const between = (from: number, to: number) => from + (to - from) * share;
  const next = {
    azimuth: between(view.azimuth, goal.azimuth),
    polar: between(view.polar, goal.polar),
    distance: between(view.distance, goal.distance),
  };
  const left = Math.max(
    Math.abs(goal.azimuth - next.azimuth),
    Math.abs(goal.polar - next.polar),
    Math.abs(goal.distance - next.distance),
  );
  return left < ARRIVED ? goal : next;
}
