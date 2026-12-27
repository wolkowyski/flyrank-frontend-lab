import { useRef, type Ref } from "react";
import {
  crossFadeShown,
  nearestPrimary,
  stillPosition,
  toHexColor,
  type StripSettings,
} from "../../../strip-bench/bledom";
import { loopGradient, loopPlace } from "../lib/preview";

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const placeOf = (settings: StripSettings, position: number) => `translateX(${loopPlace(settings, position) * 100}%)`;

/** Ties the ribbon's playhead to a ScenePreview: give one the ref and the other the callback. */
export function usePlayhead(settings: StripSettings) {
  const playhead = useRef<HTMLSpanElement>(null);
  const onStep = (position: number) => {
    if (playhead.current) playhead.current.style.transform = placeOf(settings, position);
  };
  return { playhead, onStep };
}

/** Why the strip does not show the colors asked for, or null when it does. */
function reason({ color, secondColor }: StripSettings, from: string, to: string, exact: boolean): string | null {
  if (exact) return null;
  return nearestPrimary(color) === nearestPrimary(secondColor)
    ? `Both are closest to ${from}, and it can only fade between red, green and blue, so it goes on to ${to}.`
    : "It can only fade between red, green and blue, so it takes the closest two.";
}

type FadeRibbonProps = { settings: StripSettings; playhead?: Ref<HTMLSpanElement> };

/** One loop of a cross fade, laid out flat: the colors asked for over the ones the strip shows. */
export function FadeRibbon({ settings, playhead }: FadeRibbonProps) {
  const { from, to } = crossFadeShown(settings);
  const asked = `${toHexColor(settings.color)} to ${toHexColor(settings.secondColor)}`;
  const shown = `${from.name} to ${to.name}`;
  const exact = asked === `${toHexColor(from.rgb)} to ${toHexColor(to.rgb)}`;
  const why = reason(settings, from.name, to.name, exact);
  return (
    <div className="mt-3 flex flex-col gap-1.5 text-(length:--step--1)">
      <p className="flex flex-wrap justify-between gap-x-2">
        <span className="text-graphite">You asked for</span>
        <span className="font-semibold">{asked}</span>
      </p>
      {/* The words above and below it say the same, so it is only for the eyes. */}
      <div aria-hidden="true" className="relative overflow-hidden rounded-lab bg-night">
        <div className="h-6.5" style={{ background: loopGradient(settings.color, settings.secondColor) }} />
        <div className="mt-0.5 h-10.5" style={{ background: loopGradient(from.rgb, to.rgb) }} />
        {/* As wide as the ribbon, with the line on its left edge: moving it by a share of itself moves the line by a share of the loop. */}
        <span
          ref={playhead}
          className="absolute inset-0"
          style={{ transform: placeOf(settings, stillPosition(settings)) }}
        >
          <span className="absolute inset-y-0 left-0 -ml-px w-0.75 bg-(--night-ink) outline outline-night" />
        </span>
      </div>
      <p className="flex flex-wrap justify-between gap-x-2">
        <span className="text-graphite">The strip shows</span>
        <span className="font-semibold">{capitalized(shown)}</span>
      </p>
      {why && <p className="text-graphite">{why}</p>}
    </div>
  );
}
