type StripProps = {
  /** One CSS color per LED; null leaves that LED off. */
  colors: readonly (string | null)[];
  label: string;
};

const PITCH = 10;

// The LED strip behind the monitor, drawn as a row of diodes. Every screen of the app is about
// what this strip shows, so it doubles as the app's mark. An SVG scales with its box at any width.
export function Strip({ colors, label }: StripProps) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${colors.length * PITCH + 6} 16`}
      className="block w-full bg-ink"
      preserveAspectRatio="xMidYMid meet"
    >
      {colors.map((color, i) => (
        <circle
          key={i}
          cx={3 + PITCH / 2 + i * PITCH}
          cy={8}
          r={3}
          className={color ? undefined : "fill-graphite"}
          style={color ? { fill: color, filter: `drop-shadow(0 0 2px ${color})` } : undefined}
        />
      ))}
    </svg>
  );
}
