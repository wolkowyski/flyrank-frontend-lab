"use client";

import { useEffect, useState } from "react";
import type { StripSettings } from "../../../strip-bench/bledom";
import { isAnimated, stillTime, stripColors } from "../lib/preview";
import { Strip } from "./Strip";

type ScenePreviewProps = { settings: StripSettings; label: string };

/**
 * The strip running a scene, with the strip bench's approximation of the firmware's effects. With
 * reduced motion it holds one lit moment of the effect instead of animating it.
 */
export function ScenePreview({ settings, label }: ScenePreviewProps) {
  const [t, setT] = useState(() => stillTime(settings));
  const animated = isAnimated(settings);

  // Keyed on whether it animates, not on the settings object: the chat hands a new copy of the same
  // scene on every streamed chunk, and restarting the clock each time would make the effect stutter.
  useEffect(() => {
    if (!animated || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      setT((now - start) / 1000);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [animated]);

  return <Strip colors={stripColors(settings, t)} label={label} />;
}
