import { describe, expect, it } from "vitest";
import {
  brightnessFrame,
  colorFrame,
  crossFadeEffect,
  EFFECT,
  effectCode,
  effectFrame,
  framesFor,
  MAX_FLASHES_PER_SECOND,
  nearestPreset,
  nearestPrimary,
  powerFrame,
  simulate,
  speedFrame,
  toHex,
  type StripSettings,
} from "./bledom";

// Expected frames written by hand from the table in BLEDOMProtocol.h.
describe("BLEDOM frames", () => {
  it("builds the five frame types", () => {
    expect(toHex(colorFrame([0xff, 0x00, 0x00]))).toBe("7E 07 05 03 FF 00 00 10 EF");
    expect(toHex(powerFrame(true))).toBe("7E 04 04 F0 00 01 FF 00 EF");
    expect(toHex(powerFrame(false))).toBe("7E 04 04 00 00 00 FF 00 EF");
    expect(toHex(brightnessFrame(50))).toBe("7E 04 01 32 FF FF FF 00 EF");
    expect(toHex(speedFrame(100))).toBe("7E 04 02 64 FF FF FF 00 EF");
    expect(toHex(effectFrame(EFFECT.JUMP_7))).toBe("7E 05 03 88 03 FF FF 00 EF");
  });

  it("clamps brightness and speed to 0-100", () => {
    expect(toHex(brightnessFrame(140))).toBe("7E 04 01 64 FF FF FF 00 EF");
    expect(toHex(speedFrame(-3))).toBe("7E 04 02 00 FF FF FF 00 EF");
  });
});

describe("color rules", () => {
  it("maps colors to the nearest preset after normalizing brightness", () => {
    expect(nearestPreset([80, 0, 0])).toBe(0); // dark red is still red
    expect(nearestPreset([0, 0, 0])).toBe(6); // black maps to white
    expect(nearestPreset([255, 128, 0])).toBe(3); // orange lands on yellow
    expect(nearestPreset([255, 100, 0])).toBe(0); // redder orange stays red
    expect(nearestPreset([120, 0, 120])).toBe(5); // purple
  });

  it("picks the strongest primary, ties going to red then green", () => {
    expect(nearestPrimary([10, 10, 10])).toBe(0);
    expect(nearestPrimary([0, 5, 5])).toBe(1);
    expect(nearestPrimary([0, 4, 5])).toBe(2);
  });

  it("only fades between pairs of primaries", () => {
    expect(crossFadeEffect(0, 1)).toBe(EFFECT.CROSS_FADE_RG);
    expect(crossFadeEffect(2, 0)).toBe(EFFECT.CROSS_FADE_RB);
    expect(crossFadeEffect(1, 2)).toBe(EFFECT.CROSS_FADE_GB);
    expect(crossFadeEffect(0, 0)).toBe(EFFECT.CROSS_FADE_RG); // same twice fades to the next
    expect(crossFadeEffect(2, 2)).toBe(EFFECT.CROSS_FADE_RB);
  });
});

const base: StripSettings = {
  mode: "direct",
  color: [200, 100, 0],
  secondColor: [0, 0, 255],
  randomColors: false,
  speed: 50,
  brightness: 50,
};

describe("what the driver sends", () => {
  it("chooses the same effect codes as RGBController_BLEDOM", () => {
    expect(effectCode({ ...base, mode: "breathing", color: [255, 0, 255] })).toBe(0x90);
    expect(effectCode({ ...base, mode: "breathing", randomColors: true })).toBe(EFFECT.BREATHING_7);
    expect(effectCode({ ...base, mode: "flashing", randomColors: true })).toBe(EFFECT.STROBE_7);
    expect(effectCode({ ...base, mode: "flashing", color: [0, 255, 255] })).toBe(EFFECT.STROBE + 4);
    expect(effectCode({ ...base, mode: "jumpRgb" })).toBe(EFFECT.JUMP_3);
    expect(effectCode({ ...base, mode: "crossFade", color: [255, 0, 0], secondColor: [0, 0, 255] })).toBe(
      EFFECT.CROSS_FADE_RB,
    );
    expect(effectCode({ ...base, mode: "direct" })).toBeNull();
  });

  it("dims Direct by scaling the color and keeps the strip at full brightness", () => {
    const frames = framesFor(base).map((f) => toHex(f.bytes));
    expect(frames).toEqual(["7E 04 04 F0 00 01 FF 00 EF", "7E 04 01 64 FF FF FF 00 EF", "7E 07 05 03 64 32 00 10 EF"]);
  });

  it("sends power, brightness, speed and effect for an effect", () => {
    const frames = framesFor({ ...base, mode: "jump7", speed: 80, brightness: 30 });
    expect(frames.map((f) => f.label)).toEqual(["Power on", "Brightness 30", "Speed 80", "Effect 0x88"]);
  });

  it("only sends power off for Off", () => {
    expect(framesFor({ ...base, mode: "off" }).map((f) => toHex(f.bytes))).toEqual(["7E 04 04 00 00 00 FF 00 EF"]);
  });
});

describe("preview", () => {
  it("is dark when off and scales Direct by brightness", () => {
    expect(simulate({ ...base, mode: "off" }, 3)).toEqual([0, 0, 0]);
    const [r, g, b] = simulate({ ...base, color: [255, 0, 0], brightness: 40 }, 0);
    expect([r, g, b]).toEqual([0.4, 0, 0]);
  });

  it("never flashes three or more times per second, even at full speed", () => {
    const s: StripSettings = { ...base, mode: "flashing", speed: 100, brightness: 100 };
    let flashes = 0;
    let wasOn = false;
    for (let ms = 0; ms < 4000; ms++) {
      const on = simulate(s, ms / 1000)[0] > 0;
      if (on && !wasOn) flashes++;
      wasOn = on;
    }
    expect(flashes / 4).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
  });

  it("cycles all seven colors in Jump (7 colors)", () => {
    const seen = new Set<string>();
    for (let t = 0; t < 6; t += 0.05) {
      seen.add(simulate({ ...base, mode: "jump7", speed: 0, brightness: 100 }, t).join(","));
    }
    expect(seen.size).toBe(7);
  });
});
