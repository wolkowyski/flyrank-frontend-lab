import { describe, expect, it } from "vitest";
import { initialState, isBusy, transition, type ButtonEvent, type ButtonState } from "./machine";

const run = (events: ButtonEvent[], from: ButtonState = initialState) => events.reduce(transition, from);

describe("button state machine", () => {
  it("walks the happy path back to idle", () => {
    const events: ButtonEvent[] = [{ type: "trigger" }, { type: "resolve" }, { type: "settle" }];
    const phases = events.map((_, i) => run(events.slice(0, i + 1)).phase);
    expect(phases).toEqual(["loading", "success", "idle"]);
  });

  it("goes to error on reject and keeps the reason", () => {
    const state = run([{ type: "trigger" }, { type: "reject", reason: "Timed out." }]);
    expect(state.phase).toBe("error");
    expect(state.reason).toBe("Timed out.");
    expect(state.failures).toBe(1);
  });

  it("treats a trigger in error as a retry and clears the reason", () => {
    const state = run([{ type: "trigger" }, { type: "reject", reason: "x" }, { type: "trigger" }]);
    expect(state.phase).toBe("loading");
    expect(state.reason).toBeNull();
  });

  it("counts clicks while loading or showing success instead of starting new work", () => {
    const state = run([
      { type: "trigger" },
      { type: "trigger" },
      { type: "trigger" },
      { type: "resolve" },
      { type: "trigger" },
    ]);
    expect(state.phase).toBe("success");
    expect(state.ignored).toBe(3);
  });

  it("ignores events that do not belong to the current phase", () => {
    expect(run([{ type: "resolve" }])).toBe(initialState);
    expect(run([{ type: "settle" }])).toBe(initialState);
    const loading = run([{ type: "trigger" }]);
    expect(transition(loading, { type: "settle" })).toBe(loading);
  });

  it("bumps failures on each error so the shake can replay", () => {
    const state = run([
      { type: "trigger" },
      { type: "reject", reason: "a" },
      { type: "trigger" },
      { type: "reject", reason: "b" },
    ]);
    expect(state.failures).toBe(2);
  });

  it("is busy only while it works or celebrates", () => {
    expect([isBusy("idle"), isBusy("loading"), isBusy("success"), isBusy("error")]).toEqual([false, true, true, false]);
  });
});
