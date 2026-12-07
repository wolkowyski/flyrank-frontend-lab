import { describe, expect, it } from "vitest";
import { chooseLoadPolicy } from "./loadPolicy";

const capable = { webgl: true, reducedMotion: false, saveData: false, deviceMemory: 8 };

describe("when to load the 3D view", () => {
  it("loads on its own on a capable device", () => {
    expect(chooseLoadPolicy(capable)).toBe("auto");
    expect(chooseLoadPolicy({ ...capable, deviceMemory: undefined })).toBe("auto");
  });

  it("asks first with reduced motion, data saver or little memory", () => {
    expect(chooseLoadPolicy({ ...capable, reducedMotion: true })).toBe("ask");
    expect(chooseLoadPolicy({ ...capable, saveData: true })).toBe("ask");
    expect(chooseLoadPolicy({ ...capable, deviceMemory: 2 })).toBe("ask");
  });

  it("falls back to the drawing without WebGL", () => {
    expect(chooseLoadPolicy({ ...capable, webgl: false, reducedMotion: true })).toBe("unsupported");
  });
});
