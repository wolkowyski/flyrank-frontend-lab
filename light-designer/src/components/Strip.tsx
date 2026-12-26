import type { Ref } from "react";

const LED_COUNT = 24;
const PITCH = 10;

const LEDS = Array.from({ length: LED_COUNT }, (_, i) => (
  <circle key={i} className="led" cx={3 + PITCH / 2 + i * PITCH} cy={8} r={3} />
));

type StripProps = {
  /** The strip shows one color at a time; null leaves every LED off. */
  color: string | null;
  label: string;
  ref?: Ref<SVGSVGElement>;
};

/** Lights the strip, or turns it off. The LEDs read the color from the drawing (globals.css). */
export function paintStrip(strip: SVGSVGElement, color: string | null) {
  if (color) strip.style.setProperty("--led", color);
  else strip.style.removeProperty("--led");
  strip.toggleAttribute("data-lit", color !== null);
}

// The LED strip behind the monitor, drawn as a row of diodes. Every screen of the app is about
// what this strip shows, so it doubles as the app's mark.
export function Strip({ color, label, ref }: StripProps) {
  return (
    <svg
      ref={ref}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${LED_COUNT * PITCH + 6} 16`}
      className="block w-full bg-ink"
      data-lit={color ? "" : undefined}
      style={color ? ({ "--led": color } as React.CSSProperties) : undefined}
    >
      {LEDS}
    </svg>
  );
}
