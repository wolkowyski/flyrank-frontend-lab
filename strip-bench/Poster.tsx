import { useId } from "react";

/** The static stand-in for the 3D view: same composition, drawn in SVG, about 1 kB. */
export function Poster({ glow }: { glow: string }) {
  const id = useId();
  return (
    <svg className="poster" viewBox="0 0 800 500" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="42%" r="45%">
          <stop offset="0" stopColor={glow} stopOpacity="0.85" />
          <stop offset="0.4" stopColor={glow} stopOpacity="0.35" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="500" fill="#151a18" />
      <rect width="800" height="500" fill={`url(#${id}-glow)`} />
      <rect y="372" width="800" height="128" fill="#2c241f" />
      <rect x="230" y="96" width="340" height="200" rx="6" fill="#111415" />
      <rect x="238" y="104" width="324" height="184" rx="3" fill="#0b0f13" />
      <rect x="388" y="296" width="24" height="70" fill="#1c1f21" />
      <rect x="340" y="364" width="120" height="10" rx="3" fill="#1c1f21" />
      <rect x="250" y="392" width="230" height="22" rx="4" fill="#202325" />
    </svg>
  );
}
