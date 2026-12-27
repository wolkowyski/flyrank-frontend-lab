import { useId, type CSSProperties, type Ref } from "react";

const LED_COUNT = 24;
const PITCH = 10;
const WIDTH = LED_COUNT * PITCH + 6;

const LEDS = Array.from({ length: LED_COUNT }, (_, i) => (
  <circle key={i} className="led" cx={3 + PITCH / 2 + i * PITCH} cy={8} r={3} />
));

type StripProps = {
  /** The strip shows one color at a time; null leaves every LED off. */
  color: string | null;
  label: string;
  /** Under the strip, the desk it lights: a monitor against the wall that takes its color. */
  desk?: boolean;
  ref?: Ref<SVGSVGElement>;
};

/** Lights a strip or a single LED, or turns it off. Each reads the color from its own root (globals.css). */
export function paintLight(light: SVGElement | HTMLElement, color: string | null) {
  if (light.style.getPropertyValue("--led") === (color ?? "")) return;
  if (color) light.style.setProperty("--led", color);
  else light.style.removeProperty("--led");
  light.toggleAttribute("data-lit", color !== null);
}

// The LED strip behind the monitor, drawn as a row of diodes. Every screen of the app is about
// what this strip shows, so it doubles as the app's mark.
export function Strip({ color, label, desk = false, ref }: StripProps) {
  return (
    <svg
      ref={ref}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${desk ? 166 : 16}`}
      className="block w-full rounded-lab bg-night"
      data-lit={color ? "" : undefined}
      style={color ? ({ "--led": color } as CSSProperties) : undefined}
    >
      {desk && <Desk />}
      {LEDS}
    </svg>
  );
}

function Desk() {
  const glow = useId();
  return (
    <>
      <radialGradient id={glow} cx="0.5" cy="0.42" r="0.55">
        <stop className="wall-stop" offset="0" stopOpacity="0.95" />
        <stop className="wall-stop" offset="0.45" stopOpacity="0.4" />
        <stop className="wall-stop" offset="1" stopOpacity="0" />
      </radialGradient>
      <rect className="wall-light" y="16" width={WIDTH} height="122" fill={`url(#${glow})`} />
      <rect y="138" width={WIDTH} height="28" fill="#241d19" />
      <rect x="116" y="112" width="14" height="28" fill="#161b19" />
      <rect x="98" y="138" width="50" height="4" rx="1.5" fill="#161b19" />
      <rect x="62" y="38" width="122" height="76" rx="2.5" fill="#1b211e" />
      <rect x="65" y="41" width="116" height="70" rx="1" fill="#080b0d" />
      <rect x="78" y="149" width="72" height="8" rx="1.5" fill="#161b19" />
      <rect x="160" y="148" width="8" height="10" rx="4" fill="#161b19" />
    </>
  );
}
