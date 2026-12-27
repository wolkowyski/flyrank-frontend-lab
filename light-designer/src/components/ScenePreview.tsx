"use client";

import { useEffect, useRef } from "react";
import { isAnimated, stepsPerSecond, stillPosition, type StripSettings } from "../../../strip-bench/bledom";
import { stripColor } from "../lib/preview";
import { paintStrip, Strip } from "./Strip";

type ScenePreviewProps = { settings: StripSettings; label: string; desk?: boolean };

/**
 * The strip running a scene, with the strip bench's approximation of the firmware's effects. With
 * reduced motion it holds one lit moment of the effect instead of animating it.
 */
export function ScenePreview({ settings, label, desk }: ScenePreviewProps) {
  const strip = useRef<SVGSVGElement>(null);
  // The chat hands a new copy of the same scene on every streamed chunk; restarting the clock each
  // time would make the effect stutter, so the effect below reads the latest one from here.
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  });
  const animated = isAnimated(settings);

  // A conversation can hold twenty of these. Each paints its own drawing without going through
  // React, only when the color changed, and stops while it is scrolled out of sight.
  useEffect(() => {
    const element = strip.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!animated || !element) return;
    let frame = 0;
    let visible = false;
    let position = stillPosition(latest.current);
    let last = 0;
    let painted: string | null | undefined;

    const paint = (color: string | null) => {
      if (color !== painted) paintStrip(element, color);
      painted = color;
    };
    const tick = (now: number) => {
      // Capped, so coming back to the tab does not skip ahead.
      if (last) position += Math.min((now - last) / 1000, 0.1) * stepsPerSecond(latest.current);
      last = now;
      paint(stripColor(latest.current, position));
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (motion.matches) paint(stripColor(latest.current, stillPosition(latest.current)));
      else if (visible) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      update();
    });
    observer.observe(element);
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", update);
    };
  }, [animated]);

  return <Strip ref={strip} color={stripColor(settings, stillPosition(settings))} label={label} desk={desk} />;
}
