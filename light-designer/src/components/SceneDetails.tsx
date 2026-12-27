import type { ReactNode, Ref } from "react";
import { MODES, toHexColor, type Mode, type Preset } from "../../../strip-bench/bledom";
import { modeLabel, presetShown } from "../lib/preview";
import type { Scene } from "../lib/scene";
import { FadeRibbon } from "./FadeRibbon";

type SceneChipsProps = {
  mode: Mode;
  /** As #rrggbb. Empty when the effect takes none, or when they are drawn elsewhere. */
  colors: string[];
  /** The color the strip shows, when it is not the one asked for. */
  shown?: Preset | null;
  speed: number;
  brightness: number;
};

export function SceneChips({ mode, colors, shown = null, speed, brightness }: SceneChipsProps) {
  return (
    <dl className="mt-2 flex flex-wrap gap-2 text-(length:--step--1)">
      <Chip term="Mode">{modeLabel(mode)}</Chip>
      {colors.length > 0 && (
        <Chip term={colors.length > 1 ? "Colors" : "Color"}>
          {colors.map((color, i) => (
            <Swatch key={`${i} ${color}`} color={color} name={color} />
          ))}
        </Chip>
      )}
      {shown && (
        <Chip term="The strip shows">
          <Swatch color={toHexColor(shown.rgb)} name={shown.name} />
        </Chip>
      )}
      <Chip term="Speed">{speed}</Chip>
      <Chip term="Brightness">{brightness}%</Chip>
    </dl>
  );
}

function Chip({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1 rounded-sm border border-rule px-2 py-0.5">
      <dt className="text-graphite">{term}</dt>
      <dd className="flex flex-wrap items-center gap-x-2 font-semibold">{children}</dd>
    </div>
  );
}

function Swatch({ color, name }: { color: string; name: string }) {
  return (
    <span className="flex items-center gap-1">
      <span aria-hidden="true" className="inline-block size-3 border border-rule" style={{ background: color }} />
      <span>{name}</span>
    </span>
  );
}

/** What a finished scene is made of: its settings, what the strip makes of its colors, and its frames. */
export function SceneDetails({ scene, playhead }: { scene: Scene; playhead?: Ref<HTMLSpanElement> }) {
  const { mode, color, speed, brightness } = scene.settings;
  const fades = mode === "crossFade";
  const usesColor = MODES.some((m) => m.value === mode && m.usesColor);
  return (
    <>
      <SceneChips
        mode={mode}
        // The ribbon has both colors of a cross fade.
        colors={usesColor && !fades ? [toHexColor(color)] : []}
        shown={presetShown(scene.settings)}
        speed={speed}
        brightness={brightness}
      />
      {fades && <FadeRibbon settings={scene.settings} playhead={playhead} />}
      <table className="mt-3 w-full text-left text-(length:--step--1)">
        <caption className="text-left font-semibold">Protocol frames</caption>
        <thead className="visually-hidden">
          <tr>
            <th scope="col">Step</th>
            <th scope="col">Bytes</th>
          </tr>
        </thead>
        <tbody>
          {scene.frames.map((frame) => (
            <tr key={frame.label} className="border-t border-rule">
              <th scope="row" className="py-1 pr-3 font-normal text-graphite">
                {frame.label}
              </th>
              <td className="py-1 font-mono break-all">{frame.hex}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
