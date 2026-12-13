// The chat's auto-scroll rule, as pure functions so it can be tested without a browser.

export type ScrollMetrics = { scrollTop: number; scrollHeight: number; clientHeight: number };

/** How close to the end still counts as "at the bottom": about two lines of text. */
export const NEAR_BOTTOM_PX = 48;

export function isNearBottom({ scrollTop, scrollHeight, clientHeight }: ScrollMetrics): boolean {
  return scrollHeight - scrollTop - clientHeight <= NEAR_BOTTOM_PX;
}

/**
 * Whether the log should keep following new text after a scroll event.
 * - Moved up, even a little: stop following at once, so a reader is never pulled back down
 *   while tokens keep arriving (a distance threshold alone would re-pin a small scroll up).
 *   Not when it is still exactly at the bottom: that is the browser clamping scrollTop because
 *   the log got taller (the phone's URL bar hiding) or its content shrank, not the reader.
 * - Moved down to near the bottom: follow again.
 * - Otherwise keep what it was.
 */
export function nextPinned(pinned: boolean, metrics: ScrollMetrics, previousScrollTop: number): boolean {
  const { scrollTop, scrollHeight, clientHeight } = metrics;
  const atEnd = scrollHeight - scrollTop - clientHeight <= 1;
  if (scrollTop < previousScrollTop && !atEnd) return false;
  if (isNearBottom(metrics)) return true;
  return pinned;
}
