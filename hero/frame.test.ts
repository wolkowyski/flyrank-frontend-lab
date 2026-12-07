import { describe, expect, it } from "vitest";
import { capPixelRatio, shouldAnimate, smoothToward } from "./frame";

describe("hero render decisions", () => {
  it("caps the pixel ratio at 1.5 and survives odd values", () => {
    expect(capPixelRatio(3)).toBe(1.5);
    expect(capPixelRatio(1.25)).toBe(1.25);
    expect(capPixelRatio(0)).toBe(1);
    expect(capPixelRatio(Number.NaN)).toBe(1);
  });

  it("animates only when the page is visible, on screen and motion is allowed", () => {
    const base = { pageHidden: false, onScreen: true, reducedMotion: false };
    expect(shouldAnimate(base)).toBe(true);
    expect(shouldAnimate({ ...base, pageHidden: true })).toBe(false);
    expect(shouldAnimate({ ...base, onScreen: false })).toBe(false);
    expect(shouldAnimate({ ...base, reducedMotion: true })).toBe(false);
  });

  it("eases the pointer halfway in one half-life, whatever the frame rate", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 100, y: -40 };
    expect(smoothToward(from, to, 0.35, 0.35)).toEqual({ x: 50, y: -20 });

    // 60 small steps and 1 big step over the same time land in the same place.
    let stepped = from;
    for (let i = 0; i < 60; i++) stepped = smoothToward(stepped, to, 1 / 60);
    const once = smoothToward(from, to, 1);
    expect(stepped.x).toBeCloseTo(once.x, 6);
    expect(stepped.y).toBeCloseTo(once.y, 6);
  });
});
