import { describe, expect, it } from "vitest";
import { glide, LIMITS, positionOf, START, viewAfterKey, viewFrom, type View } from "./orbit";

const press = (view: View, ...keys: string[]) =>
  keys.reduce((current, key) => {
    const next = viewAfterKey(current, key);
    if (!next) throw new Error(`${key} does nothing`);
    return next;
  }, view);

describe("the camera's place", () => {
  it("goes from a point to a view and back", () => {
    const there = positionOf(viewFrom([0.9, 1.3, 2.5]));
    [0.9, 1.3, 2.5].forEach((value, i) => expect(there[i]).toBeCloseTo(value, 10));
  });
});

describe("turning the view with the keyboard", () => {
  it("arrows go around and over the desk, plus and minus move closer and away", () => {
    expect(press(START, "ArrowLeft").azimuth).toBeLessThan(START.azimuth);
    expect(press(START, "ArrowRight").azimuth).toBeGreaterThan(START.azimuth);
    expect(positionOf(press(START, "ArrowUp"))[1]).toBeGreaterThan(positionOf(START)[1]);
    expect(positionOf(press(START, "ArrowUp", "ArrowDown"))[1]).toBeCloseTo(positionOf(START)[1], 10);
    expect(press(START, "+").distance).toBeLessThan(START.distance);
    expect(press(START, "-").distance).toBeGreaterThan(START.distance);
  });

  it("takes = and _ too, the same keys without or with Shift", () => {
    expect(press(START, "=")).toEqual(press(START, "+"));
    expect(press(START, "_")).toEqual(press(START, "-"));
  });

  it.each([
    ["ArrowLeft", "azimuth", LIMITS.azimuth[0]],
    ["ArrowRight", "azimuth", LIMITS.azimuth[1]],
    ["ArrowUp", "polar", LIMITS.polar[0]],
    ["ArrowDown", "polar", LIMITS.polar[1]],
    ["+", "distance", LIMITS.distance[0]],
    ["-", "distance", LIMITS.distance[1]],
  ] as const)("%s stops at the limit the mouse has", (key, field, limit) => {
    expect(press(START, ...Array<string>(40).fill(key))[field]).toBe(limit);
  });

  it("Home brings back the view of the start", () => {
    expect(press(START, "ArrowLeft", "ArrowUp", "+", "Home")).toEqual(START);
  });

  it("leaves every other key to the page", () => {
    for (const key of ["Tab", "Enter", " ", "PageDown", "End", "Escape", "a"]) {
      expect(viewAfterKey(START, key)).toBeNull();
    }
  });
});

describe("gliding to a view", () => {
  const goal = press(START, "ArrowLeft", "+");

  it("covers part of the way each time, and lands exactly on it", () => {
    const half = glide(START, goal, 0.5);
    expect(half.azimuth).toBeCloseTo((START.azimuth + goal.azimuth) / 2, 10);
    let view = START;
    for (let i = 0; i < 60; i++) view = glide(view, goal, 0.3);
    expect(view).toBe(goal);
  });

  it("gets there at once with reduced motion", () => {
    expect(glide(START, goal, 1)).toBe(goal);
  });
});
