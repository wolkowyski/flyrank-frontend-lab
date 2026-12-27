import { useEffect, useRef, type RefObject } from "react";
import { isAnimated, stepsPerSecond, stillPosition, type StripSettings } from "../../../strip-bench/bledom";

/**
 * Runs a scene's effect and calls onStep with its position, a few times a second or sixty, outside
 * React. A conversation can hold twenty previews and /scenes nine, so each one stops while its
 * element is scrolled out of sight. With reduced motion it stays on one lit moment of the effect.
 */
export function useStripClock(
  target: RefObject<Element | null>,
  settings: StripSettings,
  onStep: (position: number) => void,
) {
  // The chat hands a new copy of the same scene on every streamed chunk; restarting the clock each
  // time would make the effect stutter, so the effect below reads the latest one from here.
  const latest = useRef({ settings, onStep });
  useEffect(() => {
    latest.current = { settings, onStep };
  });
  const animated = isAnimated(settings);

  useEffect(() => {
    const element = target.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!animated || !element) return;
    let frame = 0;
    let visible = false;
    let position = stillPosition(latest.current.settings);
    let last = 0;

    const tick = (now: number) => {
      // Capped, so coming back to the tab does not skip ahead.
      if (last) position += Math.min((now - last) / 1000, 0.1) * stepsPerSecond(latest.current.settings);
      last = now;
      latest.current.onStep(position);
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (motion.matches) latest.current.onStep(stillPosition(latest.current.settings));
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
  }, [animated, target]);
}
