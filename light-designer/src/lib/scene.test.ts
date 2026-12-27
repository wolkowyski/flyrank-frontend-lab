import { describe, expect, it } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { sameScene, toScene } from "./scene";

const sunset: StripSettings = {
  mode: "crossFade",
  color: [255, 122, 60],
  secondColor: [123, 77, 255],
  randomColors: false,
  speed: 30,
  brightness: 70,
};

describe("toScene", () => {
  it("adds the frames the driver would send", () => {
    expect(toScene("Sunset loop", sunset)).toEqual({
      name: "Sunset loop",
      settings: sunset,
      frames: [
        { label: "Power on", hex: "7E 04 04 F0 00 01 FF 00 EF" },
        { label: "Brightness 70", hex: "7E 04 01 46 FF FF FF 00 EF" },
        { label: "Speed 30", hex: "7E 04 02 1E FF FF FF 00 EF" },
        { label: "Effect 0x93", hex: "7E 05 03 93 03 FF FF 00 EF" },
      ],
    });
  });
});

describe("sameScene", () => {
  const scene = { name: "Sunset loop", settings: sunset };

  it("compares the name and every setting, not the object", () => {
    expect(sameScene(scene, structuredClone(scene))).toBe(true);
    expect(sameScene(scene, { ...scene, name: "Sunset" })).toBe(false);
  });

  it.each([
    { mode: "direct" as const },
    { color: [255, 122, 61] as const },
    { secondColor: [0, 0, 0] as const },
    { randomColors: true },
    { speed: 31 },
    { brightness: 71 },
  ])("tells apart scenes that differ in %j", (change) => {
    expect(sameScene(scene, { ...scene, settings: { ...sunset, ...change } })).toBe(false);
  });
});
