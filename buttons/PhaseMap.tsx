import { useId } from "react";
import type { ButtonEvent, Phase } from "./machine";

/* The state machine of machine.ts, drawn. The state the button is in is filled, and the arrows that
   leave it are dark: what can happen next. */

const NODES: { phase: Phase; x: number; y: number }[] = [
  { phase: "idle", x: 45, y: 60 },
  { phase: "loading", x: 180, y: 60 },
  { phase: "success", x: 315, y: 24 },
  { phase: "error", x: 315, y: 96 },
];

interface Arrow {
  from: Phase;
  to: Phase;
  event: ButtonEvent;
  path: string;
  label: string;
  x: number;
  y: number;
}

export const ARROWS: Arrow[] = [
  { from: "idle", to: "loading", event: { type: "trigger" }, path: "M85 60H136", label: "click", x: 111, y: 53 },
  {
    from: "loading",
    to: "success",
    event: { type: "resolve" },
    path: "M212 44C228 32 246 26 271 25",
    label: "works",
    x: 236,
    y: 22,
  },
  {
    from: "loading",
    to: "error",
    event: { type: "reject", reason: "" },
    path: "M212 76C228 88 246 94 271 95",
    label: "fails",
    x: 233,
    y: 104,
  },
  {
    from: "success",
    to: "idle",
    event: { type: "settle" },
    path: "M271 14C190 -4 70 0 50 40",
    label: "after a moment",
    x: 118,
    y: 24,
  },
  {
    from: "error",
    to: "loading",
    event: { type: "trigger" },
    path: "M300 80C285 62 260 60 226 60",
    label: "click again",
    x: 268,
    y: 56,
  },
];

export function PhaseMap({ phase }: { phase: Phase }) {
  // Two maps on the page: each one needs its own names for its arrowheads.
  const id = useId();
  return (
    <svg
      className="phase-map"
      viewBox="0 0 360 120"
      role="img"
      aria-label="Map of the button's states: a click takes it from idle to loading, which ends in success or in error. Success goes back to idle after a moment, and a click on error loads again."
    >
      <defs>
        {["on", "off"].map((tone) => (
          <marker
            key={tone}
            id={`${id}-${tone}`}
            className={`phase-tip-${tone}`}
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0.8L7 4L0 7.2z" />
          </marker>
        ))}
      </defs>
      {ARROWS.map(({ from, path, label, x, y }) => {
        const on = from === phase;
        return (
          <g key={label} className="phase-arrow" data-on={on}>
            <path d={path} markerEnd={`url(#${id}-${on ? "on" : "off"})`} />
            <text x={x} y={y}>
              {label}
            </text>
          </g>
        );
      })}
      {NODES.map((node) => (
        <g key={node.phase} className="phase-node" data-phase={node.phase} data-on={node.phase === phase}>
          <rect x={node.x - 40} y={node.y - 15} width="80" height="30" rx="4" />
          <text x={node.x} y={node.y + 4.5}>
            {node.phase}
          </text>
        </g>
      ))}
    </svg>
  );
}
