/*
  A TypeScript port of the protocol half of my OpenRGB driver for ELK-BLEDOM LED strips
  (github.com/wolkowyski/OpenRGB_Custom, Controllers/BLEDOMController/BLEDOMProtocol.h).

  The frame builders, preset table, nearest-preset and cross-fade rules match the C++ code byte
  for byte; bledom.test.ts checks them against frames worked out by hand from that header.
  The preview at the end is the only invented part: the strip's own firmware runs the effects and
  does not publish its timing, so it is approximated.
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

export interface Preset {
  name: string;
  rgb: RGB;
}

/** Colors the firmware's single-color effects can show, in the order of their effect codes. */
export const PRESETS: readonly Preset[] = [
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

/** #rrggbb for a color, the format color inputs and the designer's tool use. */
export const toHexColor = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
export const fromHexColor = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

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

/**
 * The two presets a cross fade really goes between, in the order their colors were asked for. The
 * firmware's loop has a fixed order, so startsAt says at which of its two steps the first one is on.
 */
export function crossFadeShown(s: StripSettings): { from: Preset; to: Preset; startsAt: 0 | 1 } {
  const first = nearestPrimary(s.color);
  // The primaries are the first three presets, in the same order.
  const [a, b] = crossFadePair(crossFadeEffect(first, nearestPrimary(s.secondColor)));
  return first === a
    ? { from: PRESETS[a]!, to: PRESETS[b]!, startsAt: 0 }
    : { from: PRESETS[b]!, to: PRESETS[a]!, startsAt: 1 };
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
function cycleSeconds(speed: number): number {
  return 6 - (clamp(speed, 0, SPEED_MAX) / SPEED_MAX) * 5.2;
}

/**
 * Flashes per second are capped below 3 whatever the speed, to stay under the WCAG 2.3.1
 * three-flashes threshold. A real strip can flash faster; a web page should not.
 */
export const MAX_FLASHES_PER_SECOND = 2.5;

/** Going through the seven presets in order, the light gets brighter and darker again three times. */
const FLASHES_PER_JUMP7_LOOP = 3;

/** How many steps (colors, fades or breaths) an effect takes before it repeats. */
function stepsPerLoop(s: StripSettings): number {
  switch (s.mode) {
    case "jump7":
      return PRESETS.length;
    case "jumpRgb":
      return PRIMARIES.length;
    case "crossFade":
      return s.randomColors ? PRIMARIES.length : 2;
    default:
      return 1;
  }
}

/** How fast the effect moves through its steps. */
export function stepsPerSecond(s: StripSettings): number {
  const cycle = cycleSeconds(s.speed);
  if (s.mode === "flashing") return Math.min(4 / cycle, MAX_FLASHES_PER_SECOND);
  const steps = stepsPerLoop(s) / cycle;
  if (s.mode === "jump7") return Math.min(steps, (MAX_FLASHES_PER_SECOND * PRESETS.length) / FLASHES_PER_JUMP7_LOOP);
  return steps;
}

/** The moment to hold with reduced motion: halfway through the effect, where every one of them is lit. */
export const stillPosition = (s: StripSettings) => (s.mode === "flashing" ? 0 : stepsPerLoop(s) / 2);

/** Whether the light changes over time: steady color and off never do. */
export const isAnimated = (s: StripSettings) => s.mode !== "direct" && s.mode !== "off";

/**
 * What the strip shows some steps into its effect, as 0-1 floats. An approximation of the firmware.
 * It takes a position instead of a time so the caller can add up small advances: with the time
 * alone, moving the speed slider would make the effect leap back and forth, which reads as flashing.
 */
export function colorAt(s: StripSettings, position: number): [number, number, number] {
  const level = clamp(s.brightness, 0, BRIGHTNESS_MAX) / BRIGHTNESS_MAX;
  const step = Math.floor(position);
  const within = position - step;
  const presetAt = (i: number) => PRESETS[i % PRESETS.length]!.rgb;
  const ownPreset = () => (s.randomColors ? presetAt(step) : presetAt(nearestPreset(s.color)));

  let rgb: RGB;
  let k = 1;
  switch (s.mode) {
    case "off":
      return [0, 0, 0];
    case "direct":
      rgb = s.color;
      break;
    case "breathing":
      rgb = ownPreset();
      k = 0.5 - 0.5 * Math.cos(2 * Math.PI * within);
      break;
    case "flashing":
      rgb = ownPreset();
      k = within < 0.5 ? 1 : 0;
      break;
    case "jump7":
      rgb = presetAt(step);
      break;
    case "jumpRgb":
      rgb = PRIMARIES[step % PRIMARIES.length]!;
      break;
    case "crossFade": {
      const order = s.randomColors ? PRIMARIES : crossFadePair(effectCode(s)!).map((i) => PRIMARIES[i]!);
      const from = order[step % order.length]!;
      const to = order[(step + 1) % order.length]!;
      const f = 0.5 - 0.5 * Math.cos(Math.PI * within);
      rgb = [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f];
      break;
    }
  }
  return [(rgb[0] / 255) * k * level, (rgb[1] / 255) * k * level, (rgb[2] / 255) * k * level];
}

function crossFadePair(effect: number): [number, number] {
  if (effect === EFFECT.CROSS_FADE_RG) return [0, 1];
  if (effect === EFFECT.CROSS_FADE_RB) return [0, 2];
  return [1, 2];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
