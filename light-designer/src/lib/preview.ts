import {
  colorAt,
  crossFadeShown,
  MODES,
  nearestPreset,
  PRESETS,
  type Mode,
  type Preset,
  type RGB,
  type StripSettings,
} from "../../../strip-bench/bledom";

/** Below this level a diode reads as off, so it is drawn like one. */
const OFF_LEVEL = 0.02;

/** The color of the whole strip some steps into its effect, or null when its diodes look unlit. */
export function stripColor(settings: StripSettings, position: number): string | null {
  const [r, g, b] = colorAt(settings, position);
  return Math.max(r, g, b) < OFF_LEVEL ? null : cssColor([r * 255, g * 255, b * 255]);
}

const cssColor = (color: RGB) => `rgb(${color.map(Math.round).join(" ")})`;

const LOOP_STOPS = 16;

/** One loop of a fade as a CSS gradient: the first color, the second and back, eased like the preview. */
export function loopGradient(from: RGB, to: RGB): string {
  const stops = Array.from({ length: LOOP_STOPS + 1 }, (_, i) => {
    const share = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / LOOP_STOPS);
    const mix = (channel: 0 | 1 | 2) => from[channel] + (to[channel] - from[channel]) * share;
    return `${cssColor([mix(0), mix(1), mix(2)])} ${(100 * i) / LOOP_STOPS}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/** Where a cross fade is in its loop, 0 to 1, counted from the first color asked for. */
export const loopPlace = (settings: StripSettings, position: number) =>
  ((position + crossFadeShown(settings).startsAt) % 2) / 2;

/** The built-in color a breathing or flashing strip shows, when it is not the one asked for. */
export function presetShown({ mode, color, randomColors }: StripSettings): Preset | null {
  if ((mode !== "breathing" && mode !== "flashing") || randomColors) return null;
  const preset = PRESETS[nearestPreset(color)]!;
  return preset.rgb.every((channel, i) => channel === color[i]) ? null : preset;
}

export const modeLabel = (mode: Mode) => MODES.find((m) => m.value === mode)?.label ?? mode;
