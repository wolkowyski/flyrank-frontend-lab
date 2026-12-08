/*
  A TypeScript port of the protocol half of my OpenRGB driver for ELK-BLEDOM LED strips
  (github.com/wolkowyski/OpenRGB_Custom, Controllers/BLEDOMController/BLEDOMProtocol.h).

  The frame builders, preset table, nearest-preset and cross-fade rules match the C++ code byte
  for byte; bledom.test.ts checks them against frames worked out by hand from that header.
  simulate() is the only invented part: the strip's own firmware runs the effects and does not
  publish its timing, so the preview approximates it.
*/

export type RGB = readonly [number, number, number];

export type Mode = "direct" | "breathing" | "flashing" | "jump7" | "jumpRgb" | "crossFade" | "off";

export interface StripSettings {
  mode: Mode;
  color: RGB; // 0-255 per channel
  secondColor: RGB; // cross fade only
  randomColors: boolean; // breathing, flashing and cross fade can cycle the built-in colors
  speed: number; // 0-100, as the strip takes it
  brightness: number; // 0-100
}

export const MODES: { value: Mode; label: string; usesColor: boolean; canRandomize: boolean }[] = [
  { value: "direct", label: "Direct", usesColor: true, canRandomize: false },
  { value: "breathing", label: "Breathing", usesColor: true, canRandomize: true },
  { value: "flashing", label: "Flashing", usesColor: true, canRandomize: true },
  { value: "jump7", label: "Jump (7 colors)", usesColor: false, canRandomize: false },
  { value: "jumpRgb", label: "Jump (RGB)", usesColor: false, canRandomize: false },
  { value: "crossFade", label: "Cross fade (2 colors)", usesColor: true, canRandomize: true },
  { value: "off", label: "Off", usesColor: false, canRandomize: false },
];

export const BRIGHTNESS_MAX = 100;
export const SPEED_MAX = 100;

const isByte = (value: unknown, max = 0xff): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;
const isRgb = (value: unknown): value is RGB =>
  Array.isArray(value) && value.length === 3 && value.every((c) => isByte(c));

/** Checks settings that come from outside the page, such as a saved scene. */
export function isStripSettings(value: unknown): value is StripSettings {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Partial<Record<keyof StripSettings, unknown>>;
  return (
    MODES.some((m) => m.value === s.mode) &&
    isRgb(s.color) &&
    isRgb(s.secondColor) &&
    typeof s.randomColors === "boolean" &&
    isByte(s.speed, SPEED_MAX) &&
    isByte(s.brightness, BRIGHTNESS_MAX)
  );
}

export const EFFECT = {
  JUMP_3: 0x87,
  JUMP_7: 0x88,
  CROSS_FADE_3: 0x89,
  BREATHING_7: 0x8a,
  BREATHING: 0x8b, // + preset index
  CROSS_FADE_RG: 0x92,
  CROSS_FADE_RB: 0x93,
  CROSS_FADE_GB: 0x94,
  STROBE_7: 0x95,
  STROBE: 0x96, // + preset index
} as const;

/** Colors the firmware's single-color effects can show, in the order of their effect codes. */
export const PRESETS: readonly { name: string; rgb: RGB }[] = [
  { name: "red", rgb: [0xff, 0x00, 0x00] },
  { name: "green", rgb: [0x00, 0xff, 0x00] },
  { name: "blue", rgb: [0x00, 0x00, 0xff] },
  { name: "yellow", rgb: [0xff, 0xff, 0x00] },
  { name: "cyan", rgb: [0x00, 0xff, 0xff] },
  { name: "purple", rgb: [0xff, 0x00, 0xff] },
  { name: "white", rgb: [0xff, 0xff, 0xff] },
];

const PRIMARIES: RGB[] = [
  [0xff, 0, 0],
  [0, 0xff, 0],
  [0, 0, 0xff],
];

// ---- Frames: 9 bytes, 7E .. .. .. .. .. .. .. EF ----------------------------------------

export function frame(b1: number, b2: number, b3: number, b4: number, b5: number, b6: number, b7: number): Uint8Array {
  return Uint8Array.from([0x7e, b1, b2, b3, b4, b5, b6, b7, 0xef]);
}

export const colorFrame = ([r, g, b]: RGB) => frame(0x07, 0x05, 0x03, r, g, b, 0x10);
export const powerFrame = (on: boolean) =>
  on ? frame(0x04, 0x04, 0xf0, 0x00, 0x01, 0xff, 0x00) : frame(0x04, 0x04, 0x00, 0x00, 0x00, 0xff, 0x00);
export const brightnessFrame = (brightness: number) =>
  frame(0x04, 0x01, clamp(brightness, 0, BRIGHTNESS_MAX), 0xff, 0xff, 0xff, 0x00);
export const speedFrame = (speed: number) => frame(0x04, 0x02, clamp(speed, 0, SPEED_MAX), 0xff, 0xff, 0xff, 0x00);
export const effectFrame = (effect: number) => frame(0x05, 0x03, effect, 0x03, 0xff, 0xff, 0x00);

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
}

// ---- Color rules ---------------------------------------------------------------------------

/** Closest preset after normalizing to the brightest channel, so a dark red is still red.
 *  Black maps to white, as in the driver. */
export function nearestPreset([red, grn, blu]: RGB): number {
  const max = Math.max(red, grn, blu);
  if (max === 0) return PRESETS.length - 1;
  // Integer division, like the C++ code, so ties resolve the same way.
  const r = Math.trunc((red * 255) / max);
  const g = Math.trunc((grn * 255) / max);
  const b = Math.trunc((blu * 255) / max);
  let best = 0;
  let bestDistance = -1;
  PRESETS.forEach(({ rgb }, i) => {
    const distance = (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2;
    if (bestDistance < 0 || distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  });
  return best;
}

/** Strongest channel: 0 red, 1 green, 2 blue. Ties go to red, then green. */
export function nearestPrimary([red, grn, blu]: RGB): 0 | 1 | 2 {
  if (red >= grn && red >= blu) return 0;
  if (grn >= blu) return 1;
  return 2;
}

/** The firmware only fades between pairs of primaries. Same primary twice fades to the next. */
export function crossFadeEffect(first: number, second: number): number {
  let a = first;
  let b = second;
  if (a === b) b = (a + 1) % 3;
  if (a > b) [a, b] = [b, a];
  if (a === 0 && b === 1) return EFFECT.CROSS_FADE_RG;
  if (a === 0) return EFFECT.CROSS_FADE_RB;
  return EFFECT.CROSS_FADE_GB;
}

/** The effect code the driver sends for these settings, or null for Direct and Off. */
export function effectCode(s: StripSettings): number | null {
  switch (s.mode) {
    case "direct":
    case "off":
      return null;
    case "jump7":
      return EFFECT.JUMP_7;
    case "jumpRgb":
      return EFFECT.JUMP_3;
    case "crossFade":
      return s.randomColors
        ? EFFECT.CROSS_FADE_3
        : crossFadeEffect(nearestPrimary(s.color), nearestPrimary(s.secondColor));
    case "breathing":
      return s.randomColors ? EFFECT.BREATHING_7 : EFFECT.BREATHING + nearestPreset(s.color);
    case "flashing":
      return s.randomColors ? EFFECT.STROBE_7 : EFFECT.STROBE + nearestPreset(s.color);
  }
}

/** Direct mode dims by scaling the color and keeps the strip's own brightness at maximum. */
export function scaledColor([r, g, b]: RGB, brightness: number): RGB {
  const k = clamp(brightness, 0, BRIGHTNESS_MAX);
  return [
    Math.trunc((r * k) / BRIGHTNESS_MAX),
    Math.trunc((g * k) / BRIGHTNESS_MAX),
    Math.trunc((b * k) / BRIGHTNESS_MAX),
  ];
}

export interface LabeledFrame {
  label: string;
  bytes: Uint8Array;
}

/** Every frame the driver needs for these settings, starting from a strip that is off. */
export function framesFor(s: StripSettings): LabeledFrame[] {
  if (s.mode === "off") {
    return [{ label: "Power off", bytes: powerFrame(false) }];
  }
  if (s.mode === "direct") {
    return [
      { label: "Power on", bytes: powerFrame(true) },
      { label: "Brightness 100", bytes: brightnessFrame(BRIGHTNESS_MAX) },
      { label: "Color", bytes: colorFrame(scaledColor(s.color, s.brightness)) },
    ];
  }
  const effect = effectCode(s)!;
  return [
    { label: "Power on", bytes: powerFrame(true) },
    { label: `Brightness ${s.brightness}`, bytes: brightnessFrame(s.brightness) },
    { label: `Speed ${s.speed}`, bytes: speedFrame(s.speed) },
    { label: `Effect 0x${effect.toString(16).toUpperCase()}`, bytes: effectFrame(effect) },
  ];
}

// ---- Preview -------------------------------------------------------------------------------

/** Seconds for one effect cycle. Invented: faster speed, shorter cycle. */
export function cycleSeconds(speed: number): number {
  return 6 - (clamp(speed, 0, SPEED_MAX) / SPEED_MAX) * 5.2;
}

/**
 * Flashes per second are capped below 3 whatever the speed, to stay under the WCAG 2.3.1
 * three-flashes threshold. A real strip can flash faster; a web page should not.
 */
export const MAX_FLASHES_PER_SECOND = 2.5;

/** What the strip shows at time t, as 0-1 floats. An approximation of the firmware. */
export function simulate(s: StripSettings, t: number): [number, number, number] {
  const level = clamp(s.brightness, 0, BRIGHTNESS_MAX) / BRIGHTNESS_MAX;
  const cycle = cycleSeconds(s.speed);
  const phase = t / cycle;
  const presetAt = (step: number) => PRESETS[((step % PRESETS.length) + PRESETS.length) % PRESETS.length]!.rgb;

  let rgb: RGB;
  let k = 1;
  switch (s.mode) {
    case "off":
      return [0, 0, 0];
    case "direct":
      rgb = s.color;
      break;
    case "breathing": {
      rgb = s.randomColors ? presetAt(Math.floor(phase)) : PRESETS[nearestPreset(s.color)]!.rgb;
      k = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase);
      break;
    }
    case "flashing": {
      const flashes = Math.min(1 / (cycle / 4), MAX_FLASHES_PER_SECOND);
      const step = Math.floor(t * flashes);
      rgb = s.randomColors ? presetAt(step) : PRESETS[nearestPreset(s.color)]!.rgb;
      k = (t * flashes) % 1 < 0.5 ? 1 : 0;
      break;
    }
    case "jump7":
      rgb = presetAt(Math.floor(phase * 7));
      break;
    case "jumpRgb":
      rgb = PRIMARIES[Math.floor(phase * 3) % 3]!;
      break;
    case "crossFade": {
      const order: RGB[] = s.randomColors ? PRIMARIES : crossFadePair(effectCode(s)!).map((i) => PRIMARIES[i]!);
      const position = phase * order.length;
      const from = order[Math.floor(position) % order.length]!;
      const to = order[(Math.floor(position) + 1) % order.length]!;
      const f = 0.5 - 0.5 * Math.cos(Math.PI * (position % 1));
      rgb = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f];
      break;
    }
  }
  return [(rgb[0] / 255) * k * level, (rgb[1] / 255) * k * level, (rgb[2] / 255) * k * level];
}

function crossFadePair(effect: number): number[] {
  if (effect === EFFECT.CROSS_FADE_RG) return [0, 1];
  if (effect === EFFECT.CROSS_FADE_RB) return [0, 2];
  return [1, 2];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
