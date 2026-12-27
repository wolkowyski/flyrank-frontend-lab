"use client";

import { useRef } from "react";
import { stillPosition, type StripSettings } from "../../../strip-bench/bledom";
import { stripColor } from "../lib/preview";
import { paintLight, Strip } from "./Strip";
import { useStripClock } from "./useStripClock";

type ScenePreviewProps = {
  settings: StripSettings;
  label: string;
  desk?: boolean;
  /** Hears each position of the effect, to move something else along with the strip. */
  onStep?: (position: number) => void;
};

/** The strip running a scene, with the strip bench's approximation of the firmware's effects. */
export function ScenePreview({ settings, label, desk, onStep }: ScenePreviewProps) {
  const strip = useRef<SVGSVGElement>(null);
  useStripClock(strip, settings, (position) => {
    if (strip.current) paintLight(strip.current, stripColor(settings, position));
    onStep?.(position);
  });
  return <Strip ref={strip} color={stripColor(settings, stillPosition(settings))} label={label} desk={desk} />;
}
