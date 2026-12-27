import { describe, expect, it } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { loopGradient, loopPlace, presetShown, stripColor } from "./preview";

const base: StripSettings = {
  mode: "direct",
  color: [255, 128, 0],
  secondColor: [0, 0, 0],
  randomColors: false,
  speed: 0,
  brightness: 100,
};

describe("stripColor", () => {
  it("gives the color as CSS, dimmed with brightness", () => {
    expect(stripColor(base, 0)).toBe("rgb(255 128 0)");
    expect(stripColor({ ...base, brightness: 50 }, 0)).toBe("rgb(128 64 0)");
  });

  it("is null for a strip that is off, or breathing at its low point", () => {
    expect(stripColor({ ...base, mode: "off" }, 0)).toBeNull();
    expect(stripColor({ ...base, mode: "breathing" }, 0)).toBeNull();
  });
});

describe("loopGradient", () => {
  it("goes from the first color to the second and back, over one loop", () => {
    const stops = loopGradient([255, 0, 0], [0, 0, 255]).match(/rgb\([^)]+\) [\d.]+%/g) ?? [];
    expect(stops[0]).toBe("rgb(255 0 0) 0%");
    expect(stops[(stops.length - 1) / 2]).toBe("rgb(0 0 255) 50%");
    expect(stops.at(-1)).toBe("rgb(255 0 0) 100%");
  });
});

describe("loopPlace", () => {
  const fade: StripSettings = { ...base, mode: "crossFade", color: [255, 0, 0], secondColor: [0, 0, 255] };

  it("says how far through the loop the strip is, from 0 to 1", () => {
    expect([0, 0.5, 1, 2, 2.5].map((position) => loopPlace(fade, position))).toEqual([0, 0.25, 0.5, 0, 0.25]);
  });

  it("starts at the first color asked for, wherever the firmware's own loop starts", () => {
    const reversed = { ...fade, color: fade.secondColor, secondColor: fade.color };
    expect([1, 2].map((position) => loopPlace(reversed, position))).toEqual([0, 0.5]);
  });
});

describe("presetShown", () => {
  it("names the built-in color a breathing or flashing strip uses instead of the one asked for", () => {
    expect(presetShown({ ...base, mode: "breathing" })?.name).toBe("yellow");
    expect(presetShown({ ...base, mode: "flashing", color: [250, 10, 10] })?.name).toBe("red");
  });

  it("is null when the strip shows the very color, or the effect does not take one", () => {
    expect(presetShown({ ...base, mode: "breathing", color: [0, 0, 255] })).toBeNull();
    expect(presetShown(base)).toBeNull();
    expect(presetShown({ ...base, mode: "jump7" })).toBeNull();
  });
});
