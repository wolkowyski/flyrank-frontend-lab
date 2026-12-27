import type { ReactNode } from "react";
import { SCENE_ERROR_MESSAGES } from "../../lib/ai/errors";
import type { DesignerMessage, SceneInput } from "../../lib/ai/tools";
import { toHexColor } from "../../../../strip-bench/bledom";
import { modeLabel } from "../../lib/preview";
import { sameScene, type Scene } from "../../lib/scene";
import { ScenePreview } from "../ScenePreview";
import { Strip } from "../Strip";

export type SceneToolPart = Extract<DesignerMessage["parts"][number], { type: "tool-designScene" }>;

type ToolPartProps = {
  part: SceneToolPart;
  /** The scene on the strip preview, if any. */
  appliedScene: Scene | null;
  onApply: (scene: Scene) => void;
};

const GENERIC_ERROR = "Something went wrong while building it. Try asking again.";

/**
 * One call to the designScene tool, drawn for the state it is in. Each state answers a different
 * question: what is it doing, with what input, what came back, what went wrong. The strip stays in
 * the same place in every state and the details fade in, so a state change never jumps.
 */
export function ToolPart({ part, appliedScene, onApply }: ToolPartProps) {
  switch (part.state) {
    case "input-streaming":
      return (
        <ToolFrame state={part.state} status={<Busy>Designing a scene</Busy>}>
          <p className="text-graphite">{part.input?.name ? `“${part.input.name}”` : "Choosing a name"}</p>
        </ToolFrame>
      );
    case "input-available":
      return (
        <ToolFrame
          state={part.state}
          status={<Busy>Building the frames</Busy>}
          strip={<Strip color={part.input.color} label={`Scene preview, ${part.input.color}`} />}
        >
          <p className="font-semibold">{part.input.name}</p>
          <InputSummary input={part.input} />
        </ToolFrame>
      );
    case "output-available":
      return (
        <SceneCard
          scene={part.output}
          applied={appliedScene !== null && sameScene(part.output, appliedScene)}
          onApply={onApply}
        />
      );
    case "output-error":
      return (
        <ToolFrame state={part.state} tone="danger" status="Couldn’t build this scene">
          <div role="alert">
            <p>{SCENE_ERROR_MESSAGES.includes(part.errorText) ? part.errorText : GENERIC_ERROR}</p>
            {part.input?.name && <p className="mt-1 text-graphite">Asked for: {part.input.name}</p>}
          </div>
        </ToolFrame>
      );
    // The app does not ask for approval (applying a scene only changes the local preview), but the
    // SDK's tool parts have these states too, so they get a plain rendering instead of a crash.
    case "approval-requested":
    case "approval-responded":
      return (
        <ToolFrame state={part.state} status="Waiting for approval">
          <p className="text-graphite">This scene runs once it is approved.</p>
        </ToolFrame>
      );
    case "output-denied":
      return (
        <ToolFrame state={part.state} status="Not run">
          <p className="text-graphite">The scene was declined, so nothing was built.</p>
        </ToolFrame>
      );
    default: {
      const unhandled: never = part;
      return unhandled;
    }
  }
}

function SceneCard({ scene, applied, onApply }: { scene: Scene; applied: boolean; onApply: (scene: Scene) => void }) {
  const { settings } = scene;
  return (
    <ToolFrame
      state="output-available"
      status="Scene ready"
      strip={<ScenePreview settings={settings} label={`Scene preview, ${scene.name}: ${modeLabel(settings.mode)}`} />}
    >
      <p className="font-semibold">{scene.name}</p>
      <InputSummary
        input={{
          mode: settings.mode,
          color: toHexColor(settings.color),
          speed: settings.speed,
          brightness: settings.brightness,
        }}
      />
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
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onApply(scene)}
          className="min-h-11 rounded-lab bg-ink px-4 py-2 font-semibold text-paper"
        >
          Apply to strip
        </button>
        {applied && <p className="text-(length:--step--1) font-semibold">On the strip now</p>}
      </div>
    </ToolFrame>
  );
}

type Summary = Pick<SceneInput, "mode" | "color" | "speed" | "brightness">;

function InputSummary({ input }: { input: Summary }) {
  const items = [
    ["Mode", modeLabel(input.mode)],
    ["Color", input.color],
    ["Speed", String(input.speed)],
    ["Brightness", `${input.brightness}%`],
  ] as const;
  return (
    <dl className="mt-2 flex flex-wrap gap-2 text-(length:--step--1)">
      {items.map(([term, value]) => (
        <div key={term} className="flex items-center gap-1 rounded-sm border border-rule px-2 py-0.5">
          <dt className="text-graphite">{term}</dt>
          <dd className="flex items-center gap-1 font-semibold">
            {term === "Color" && (
              <span
                aria-hidden="true"
                className="inline-block size-3 border border-rule"
                style={{ background: value }}
              />
            )}
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Busy({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span className="thinking-dots" aria-hidden="true" />
    </>
  );
}

type ToolFrameProps = {
  state: SceneToolPart["state"];
  status: ReactNode;
  /** Unlit until there is a color to show. */
  strip?: ReactNode;
  tone?: "neutral" | "danger";
  children: ReactNode;
};

function ToolFrame({
  state,
  status,
  strip = <Strip color={null} label="Scene preview, not lit yet" />,
  tone = "neutral",
  children,
}: ToolFrameProps) {
  return (
    <div
      className={`mb-3 rounded-lab border bg-paper p-3 ${tone === "danger" ? "border-l-4 border-danger" : "border-rule"}`}
    >
      <p className={`text-(length:--step--1) font-semibold ${tone === "danger" ? "text-danger" : "text-graphite"}`}>
        {status}
      </p>
      <div className="mt-2">{strip}</div>
      {/* Keyed by state: the frame and its strip stay put, the details re-mount and fade in. */}
      <div key={state} className="tool-details mt-2">
        {children}
      </div>
    </div>
  );
}
