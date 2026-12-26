import { describe, expect, it } from "vitest";
import { capPixelRatio, ease, shouldAnimate } from "./frame";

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
    expect(ease(0, 100, 0.35, 0.35)).toBe(50);
    expect(ease(0, -40, 0.35, 0.35)).toBe(-20);

    // 60 small steps and 1 big step over the same time land in the same place.
    let stepped = 0;
    for (let i = 0; i < 60; i++) stepped = ease(stepped, 100, 1 / 60);
    expect(stepped).toBeCloseTo(ease(0, 100, 1), 6);
  });
});
