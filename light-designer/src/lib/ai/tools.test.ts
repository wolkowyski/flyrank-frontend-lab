import { describe, expect, it } from "vitest";
import { z } from "zod";
import { BRIGHTNESS_MAX, framesFor, SPEED_MAX, toHex } from "../../../../strip-bench/bledom";
import { SCENE_ERRORS, SceneError } from "./errors";
import { buildScene, sceneInputSchema, type SceneInput } from "./tools";

const reading: SceneInput = { name: "Warm reading", mode: "direct", color: "#ffb347", speed: 0, brightness: 60 };

describe("sceneInputSchema", () => {
  it("accepts a scene at the strip's limits", () => {
    expect(sceneInputSchema.safeParse({ ...reading, speed: SPEED_MAX, brightness: BRIGHTNESS_MAX }).success).toBe(true);
    expect(sceneInputSchema.safeParse({ ...reading, speed: 0, brightness: 0 }).success).toBe(true);
  });

  it("accepts colors in either case, as the JSON Schema sent to the model does", () => {
    expect(sceneInputSchema.safeParse({ ...reading, color: "#8B0000" }).success).toBe(true);
    expect(z.toJSONSchema(sceneInputSchema).properties?.color).toMatchObject({ pattern: "^#[0-9a-fA-F]{6}$" });
  });

  it.each([
    ["speed above the maximum", { speed: SPEED_MAX + 1 }],
    ["brightness above the maximum", { brightness: BRIGHTNESS_MAX + 1 }],
    ["a negative speed", { speed: -1 }],
    ["a fractional brightness", { brightness: 50.5 }],
    ["a mode the strip does not have", { mode: "rainbow" }],
    ["a color that is not #rrggbb", { color: "amber" }],
    ["an empty name", { name: "  " }],
  ])("rejects %s", (_, change) => {
    expect(sceneInputSchema.safeParse({ ...reading, ...change }).success).toBe(false);
  });
});

describe("buildScene", () => {
  it("returns the settings and the same frames the strip bench sends", () => {
    const scene = buildScene({ ...reading, name: "  Warm reading  " });
    expect(scene.name).toBe("Warm reading");
    expect(scene.settings).toEqual({
      mode: "direct",
      color: [0xff, 0xb3, 0x47],
      secondColor: [0, 0, 0],
      randomColors: false,
      speed: 0,
      brightness: 60,
    });
    expect(scene.frames).toEqual(framesFor(scene.settings).map(({ label, bytes }) => ({ label, hex: toHex(bytes) })));
  });

  it("uses the second color for a cross fade", () => {
    const scene = buildScene({ ...reading, mode: "crossFade", color: "#FF0000", secondColor: "#0000ff" });
    expect(scene.settings.secondColor).toEqual([0, 0, 0xff]);
    expect(scene.frames.at(-1)?.label).toBe("Effect 0x93");
  });

  it("fails with a designed message when a cross fade has only one color", () => {
    const build = () => buildScene({ ...reading, mode: "crossFade" });
    expect(build).toThrow(SceneError);
    expect(build).toThrow(SCENE_ERRORS.crossFadeNeedsTwoColors);
  });
});
