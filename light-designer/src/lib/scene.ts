import { framesFor, toHex, type StripSettings } from "../../../strip-bench/bledom";

export type Scene = {
  name: string;
  settings: StripSettings;
  /** What the driver would send, in order, as hex bytes. */
  frames: { label: string; hex: string }[];
};

export const toScene = (name: string, settings: StripSettings): Scene => ({
  name,
  settings,
  frames: framesFor(settings).map(({ label, bytes }) => ({ label, hex: toHex(bytes) })),
});

type NamedSettings = Pick<Scene, "name" | "settings">;

/** The same light under the same name. The chat hands out a new copy on every chunk, so the object says nothing. */
export function sameScene(a: NamedSettings, b: NamedSettings): boolean {
  const [x, y] = [a.settings, b.settings];
  return (
    a.name === b.name &&
    x.mode === y.mode &&
    x.color.every((channel, i) => channel === y.color[i]) &&
    x.secondColor.every((channel, i) => channel === y.secondColor[i]) &&
    x.randomColors === y.randomColors &&
    x.speed === y.speed &&
    x.brightness === y.brightness
  );
}
