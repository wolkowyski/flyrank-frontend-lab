import { cycleSeconds, MODES, simulate, type Mode, type StripSettings } from "../../../strip-bench/bledom";

export const LED_COUNT = 24;

/** Every diode unlit. */
export const OFF_STRIP = Array<null>(LED_COUNT).fill(null);

/** Below this level a diode reads as off, so it is drawn like one. */
const OFF_LEVEL = 0.02;

/** The strip shows one color at a time: every diode gets the simulated color at time t, in seconds. */
export function stripColors(settings: StripSettings, t: number, count = LED_COUNT): (string | null)[] {
  const [r, g, b] = simulate(settings, t);
  const color = Math.max(r, g, b) < OFF_LEVEL ? null : `rgb(${[r, g, b].map((c) => Math.round(c * 255)).join(" ")})`;
  return Array<string | null>(count).fill(color);
}

/** The moment shown instead of the animation with reduced motion: half a cycle, where every effect is lit. */
export const stillTime = (settings: StripSettings) => cycleSeconds(settings.speed) / 2;

/** Whether the preview changes over time: steady color and off never do. */
export const isAnimated = (settings: StripSettings) => settings.mode !== "direct" && settings.mode !== "off";

export const modeLabel = (mode: Mode) => MODES.find((m) => m.value === mode)?.label ?? mode;
