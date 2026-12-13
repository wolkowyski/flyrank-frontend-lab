import { describe, expect, it } from "vitest";
import { isNearBottom, NEAR_BOTTOM_PX, nextPinned } from "./scroll";

// A 400 px tall log holding 1000 px of messages: the bottom is at scrollTop 600.
const at = (scrollTop: number) => ({ scrollTop, scrollHeight: 1000, clientHeight: 400 });

describe("isNearBottom", () => {
  it("is true at the bottom and within the threshold", () => {
    expect(isNearBottom(at(600))).toBe(true);
    expect(isNearBottom(at(600 - NEAR_BOTTOM_PX))).toBe(true);
  });

  it("is false farther up", () => {
    expect(isNearBottom(at(600 - NEAR_BOTTOM_PX - 1))).toBe(false);
  });

  it("is true when everything fits", () => {
    expect(isNearBottom({ scrollTop: 0, scrollHeight: 300, clientHeight: 400 })).toBe(true);
  });
});

describe("nextPinned", () => {
  it("releases the pin on any scroll up, even one inside the threshold", () => {
    expect(nextPinned(true, at(590), 600)).toBe(false);
    expect(nextPinned(true, at(500), 600)).toBe(false);
  });

  it("stays released while the reader scrolls around above the bottom", () => {
    expect(nextPinned(false, at(300), 200)).toBe(false);
  });

  it("pins again when the reader comes back to the bottom", () => {
    expect(nextPinned(false, at(580), 500)).toBe(true);
  });

  it("keeps following when the browser clamps scrollTop to a new, closer bottom", () => {
    // The log grew from 400 to 450 px tall: the bottom moved from 600 to 550.
    expect(nextPinned(true, { scrollTop: 550, scrollHeight: 1000, clientHeight: 450 }, 600)).toBe(true);
  });

  it("keeps following when the log itself scrolls to the new bottom", () => {
    expect(nextPinned(true, at(600), 560)).toBe(true);
  });
});
