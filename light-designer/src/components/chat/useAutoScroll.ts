import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { nextPinned } from "../../lib/scroll";

/**
 * Keeps a scrollable element at its bottom as its content grows, but only while the reader is
 * there: scrolling up releases it, scrolling back down (or jumpToLatest) takes it again.
 */
export function useAutoScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const lastTop = useRef(0);
  const [pinned, setPinned] = useState(true);

  const setPin = useCallback((value: boolean) => {
    pinnedRef.current = value;
    setPinned(value);
  }, []);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = nextPinned(pinnedRef.current, el, lastTop.current);
    lastTop.current = el.scrollTop;
    if (next !== pinnedRef.current) setPin(next);
  }, [setPin]);

  // After every render (each streamed word is one) and before paint, so a pinned log never shows
  // a frame with the new text below the fold. A render without new content changes nothing.
  // The reader may have scrolled since the last scroll event was handled (events fire once per
  // frame, words can arrive in between): read the position first, or this would undo their scroll.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    onScroll();
    if (!pinnedRef.current) return;
    el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
  });

  const jumpToLatest = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setPin(true);
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: instant ? "auto" : "smooth" });
  }, [setPin]);

  return { ref, onScroll, pinned, jumpToLatest };
}
