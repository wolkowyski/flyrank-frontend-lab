import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { STORAGE_KEY as BENCH_KEY } from "../../../strip-bench/scenes";
import { keepScene, removeScene, sceneId, STORAGE_KEY, useSavedScenes } from "./savedScenes";

const sunset: StripSettings = {
  mode: "crossFade",
  color: [255, 122, 60],
  secondColor: [123, 77, 255],
  randomColors: false,
  speed: 30,
  brightness: 70,
};
const reading: StripSettings = { ...sunset, mode: "direct", color: [255, 179, 71], secondColor: [0, 0, 0], speed: 0 };

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as unknown;

beforeEach(() => localStorage.clear());

describe("sceneId", () => {
  it.each([
    ["Sunset loop", "sunset-loop"],
    ["  Désk   glow! ", "desk-glow"],
    ["Luz de lectura", "luz-de-lectura"],
    ["夜の光", "夜の光"],
    ["✨", "✨"], // nothing to spell, so the name itself
  ])("turns %j into the address %j", (name, id) => {
    expect(sceneId(name)).toBe(id);
  });
});

describe("the saved scenes", () => {
  it("start empty, and keep what is saved in this browser under the app's own key", () => {
    const { result } = renderHook(() => useSavedScenes());
    expect(result.current).toEqual({ scenes: [], persistent: true });

    act(() => {
      expect(keepScene("Sunset loop", sunset)).toEqual({ ok: true, name: "Sunset loop" });
    });
    expect(result.current?.scenes).toEqual([{ name: "Sunset loop", settings: sunset }]);
    expect(stored()).toEqual([{ name: "Sunset loop", settings: sunset }]);
    expect(localStorage.getItem(BENCH_KEY)).toBeNull();
  });

  it("refuse a name that is taken, and one that would share its address", () => {
    renderHook(() => useSavedScenes());
    act(() => void keepScene("Sunset 1", sunset));
    const taken = { ok: false, error: "You already have a scene called Sunset 1" };
    expect(keepScene("sunset 1", reading)).toEqual(taken);
    expect(keepScene("Sunset-1", reading)).toEqual(taken);
    expect(stored()).toEqual([{ name: "Sunset 1", settings: sunset }]);
  });

  it("removes one by name", () => {
    const { result } = renderHook(() => useSavedScenes());
    act(() => void keepScene("Sunset loop", sunset));
    act(() => void keepScene("Reading", reading));
    act(() => removeScene("Sunset loop"));
    expect(result.current?.scenes.map((s) => s.name)).toEqual(["Reading"]);
    expect(stored()).toEqual([{ name: "Reading", settings: reading }]);
  });

  it("follow another tab while the screen is open, and catch up when it was not", () => {
    const other = [{ name: "From the other tab", settings: reading }];
    const first = renderHook(() => useSavedScenes());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(other));
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY })));
    expect(first.result.current?.scenes).toEqual(other);
    first.unmount();

    localStorage.setItem(STORAGE_KEY, "[]"); // nobody was listening
    const second = renderHook(() => useSavedScenes());
    expect(second.result.current?.scenes).toEqual([]);
  });

  it("stay for the visit when the browser refuses to store them, and say so", () => {
    const { result, unmount } = renderHook(() => useSavedScenes());
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    act(() => void keepScene("Sunset loop", sunset));
    setItem.mockRestore();
    expect(result.current).toEqual({ scenes: [{ name: "Sunset loop", settings: sunset }], persistent: false });

    // Another screen of the app still finds it.
    unmount();
    expect(renderHook(() => useSavedScenes()).result.current?.scenes).toHaveLength(1);
  });
});
