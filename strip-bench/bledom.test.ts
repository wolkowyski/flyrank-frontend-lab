import { describe, expect, it } from "vitest";
import {
  brightnessFrame,
  colorAt,
  colorFrame,
  crossFadeEffect,
  crossFadeShown,
  EFFECT,
  effectCode,
  effectFrame,
  framesFor,
  MAX_FLASHES_PER_SECOND,
  MODES,
  nearestPreset,
  nearestPrimary,
  powerFrame,
  PRESETS,
  speedFrame,
  stepsPerSecond,
  stillPosition,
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

describe("what a cross fade really shows", () => {
  const fade: StripSettings = {
    mode: "crossFade",
    color: [0xff, 0x7a, 0x3c],
    secondColor: [0x7b, 0x4d, 0xff],
    randomColors: false,
    speed: 30,
    brightness: 100,
  };

  it("names the two presets, each under the color that asked for it", () => {
    expect(crossFadeShown(fade)).toEqual({ from: PRESETS[0], to: PRESETS[2], startsAt: 0 });
  });

  it("keeps the asked order when the firmware's pair runs the other way", () => {
    const shown = crossFadeShown({ ...fade, color: fade.secondColor, secondColor: fade.color });
    expect(shown).toEqual({ from: PRESETS[2], to: PRESETS[0], startsAt: 1 });
  });

  it("goes on to the next primary when both colors land on the same one", () => {
    const shown = crossFadeShown({ ...fade, secondColor: [0xff, 0x20, 0] });
    expect([shown.from.name, shown.to.name]).toEqual(["red", "green"]);
    const blues = crossFadeShown({ ...fade, color: [0, 0, 200], secondColor: [0, 20, 255] });
    expect([blues.from.name, blues.to.name]).toEqual(["blue", "red"]);
  });

  it("agrees with the preview: the first color is at full at the step it starts at", () => {
    for (const s of [fade, { ...fade, color: fade.secondColor, secondColor: fade.color }]) {
      const { from, to, startsAt } = crossFadeShown(s);
      expect(colorAt(s, startsAt)).toEqual(from.rgb.map((c) => c / 255));
      expect(colorAt(s, startsAt + 1)).toEqual(to.rgb.map((c) => c / 255));
    }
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

/** How often the light gets clearly brighter and darker again. WCAG counts changes of 10% or more. */
function flashesPerSecond(s: StripSettings, seconds = 20) {
  let flashes = 0;
  let rising = false;
  let extreme = 0; // the lowest point while it falls, the highest while it rises
  for (let ms = 0; ms < seconds * 1000; ms++) {
    const [r, g, b] = colorAt(s, (ms / 1000) * stepsPerSecond(s));
    const now = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    extreme = rising ? Math.max(extreme, now) : Math.min(extreme, now);
    if (Math.abs(now - extreme) < 0.1) continue;
    rising = !rising;
    extreme = now;
    if (rising) flashes++;
  }
  return flashes / seconds;
}

describe("preview", () => {
  it("is dark when off and scales Direct by brightness", () => {
    expect(colorAt({ ...base, mode: "off" }, 3)).toEqual([0, 0, 0]);
    expect(colorAt({ ...base, color: [255, 0, 0], brightness: 40 }, 0)).toEqual([0.4, 0, 0]);
  });

  it.each(MODES.map((m) => m.value))("%s never flashes three or more times per second, even at full speed", (mode) => {
    for (const randomColors of [false, true]) {
      const s: StripSettings = { ...base, mode, randomColors, speed: 100, brightness: 100 };
      expect(flashesPerSecond(s)).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND + 0.1);
    }
  });

  it("cycles all seven colors in Jump (7 colors)", () => {
    const colors = Array.from({ length: 14 }, (_, step) => colorAt({ ...base, mode: "jump7" }, step).join(","));
    expect(new Set(colors).size).toBe(7);
  });

  it("holds a lit moment of every effect with reduced motion, at any speed", () => {
    for (const { value: mode } of MODES.filter((m) => m.value !== "off")) {
      for (const speed of [0, 45, 80, 94, 100]) {
        const s: StripSettings = { ...base, mode, speed, brightness: 100 };
        expect(Math.max(...colorAt(s, stillPosition(s))), `${mode} at ${speed}`).toBeGreaterThan(0.5);
      }
    }
  });
});
