import { describe, expect, it } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { isAnimated, LED_COUNT, stillTime, stripColors } from "./preview";

const base: StripSettings = {
  mode: "direct",
  color: [255, 128, 0],
  secondColor: [0, 0, 0],
  randomColors: false,
  speed: 0,
  brightness: 100,
};

describe("stripColors", () => {
  it("lights every diode with the same color", () => {
    const colors = stripColors(base, 0);
    expect(colors).toHaveLength(LED_COUNT);
    expect(new Set(colors)).toEqual(new Set(["rgb(255 128 0)"]));
  });

  it("draws a strip that is off, or breathing at its low point, as unlit diodes", () => {
    expect(stripColors({ ...base, mode: "off" }, 0).every((c) => c === null)).toBe(true);
    expect(stripColors({ ...base, mode: "breathing" }, 0).every((c) => c === null)).toBe(true);
  });

  it("dims with brightness", () => {
    expect(stripColors({ ...base, brightness: 50 }, 0, 1)).toEqual(["rgb(128 64 0)"]);
  });
});

describe("stillTime", () => {
  it.each(["breathing", "flashing", "jump7", "jumpRgb", "crossFade"] as const)(
    "shows %s lit when motion is reduced",
    (mode) => {
      const settings = { ...base, mode, speed: 40 };
      expect(stripColors(settings, stillTime(settings), 1)[0]).not.toBeNull();
    },
  );
});

describe("isAnimated", () => {
  it("animates effects only", () => {
    expect(isAnimated(base)).toBe(false);
    expect(isAnimated({ ...base, mode: "off" })).toBe(false);
    expect(isAnimated({ ...base, mode: "breathing" })).toBe(true);
  });
});
