import { colorAt, MODES, type Mode, type StripSettings } from "../../../strip-bench/bledom";

/** Below this level a diode reads as off, so it is drawn like one. */
const OFF_LEVEL = 0.02;

/** The color of the whole strip some steps into its effect, or null when its diodes look unlit. */
export function stripColor(settings: StripSettings, position: number): string | null {
  const [r, g, b] = colorAt(settings, position);
  return Math.max(r, g, b) < OFF_LEVEL ? null : `rgb(${[r, g, b].map((c) => Math.round(c * 255)).join(" ")})`;
}

export const modeLabel = (mode: Mode) => MODES.find((m) => m.value === mode)?.label ?? mode;
