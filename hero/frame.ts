/*
  The decisions behind the render loop, kept as pure functions so they can be tested without a
  GPU. main.ts wires them to the browser.
*/

/** Retina phones report a pixel ratio of 3; a fullscreen shader at 3x costs 9x the pixels of 1x
 *  for a picture nobody can tell apart from 1.5x. */
export const MAX_PIXEL_RATIO = 1.5;

export function capPixelRatio(devicePixelRatio: number, max = MAX_PIXEL_RATIO): number {
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) return 1;
  return Math.min(devicePixelRatio, max);
}

export interface Visibility {
  pageHidden: boolean;
  onScreen: boolean;
  reducedMotion: boolean;
}

/** The loop runs only when someone can see it move. */
export function shouldAnimate({ pageHidden, onScreen, reducedMotion }: Visibility): boolean {
  return !pageHidden && onScreen && !reducedMotion;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Moves the shader's pointer toward the real one with exponential smoothing, so a fast flick
 * of the mouse turns into a slow lean. Frame-rate independent: the same lean at 30 or 144 fps.
 */
export function smoothToward(current: Point, target: Point, dtSeconds: number, halfLifeSeconds = 0.35): Point {
  const k = 1 - Math.pow(0.5, dtSeconds / halfLifeSeconds);
  return { x: current.x + (target.x - current.x) * k, y: current.y + (target.y - current.y) * k };
}

/** The still frame shown with reduced motion. Picked by eye: every link carries a visible pulse. */
export const STILL_FRAME_TIME = 14.2;
