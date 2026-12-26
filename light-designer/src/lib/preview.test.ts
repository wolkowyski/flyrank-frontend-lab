import { describe, expect, it } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { stripColor } from "./preview";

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
