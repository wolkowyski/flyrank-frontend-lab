import { describe, expect, it } from "vitest";
import { initialState, transition } from "./machine";
import { ARROWS } from "./PhaseMap";

describe("the map of states", () => {
  it.each(ARROWS)("draws what the machine does: $from to $to", ({ from, to, event }) => {
    expect(transition({ ...initialState, phase: from }, event).phase).toBe(to);
  });
});
