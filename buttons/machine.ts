/*
  The button's brain: a small state machine with no DOM in it, so every rule can be unit tested.

    idle ──trigger──▶ loading ──resolve──▶ success ──settle──▶ idle
      ▲                  │
      │                reject
      │                  ▼
      └──── trigger ── error   (the same trigger is the retry)

  Any event that does not appear above is ignored and the state stays as it is. That single rule
  is what makes the button safe to spam: a second click while loading is not an error, it is a
  no-op, and the machine counts it so the demo can show it.
*/

export type Phase = "idle" | "loading" | "success" | "error";

export type ButtonEvent =
  | { type: "trigger" }
  | { type: "resolve" }
  | { type: "reject"; reason: string }
  | { type: "settle" };

export interface ButtonState {
  phase: Phase;
  /** Bumped on every failure so the error animation can play again on the next one. */
  failures: number;
  /** Clicks that arrived while the button was busy and were dropped on purpose. */
  ignored: number;
  reason: string | null;
}

export const initialState: ButtonState = {
  phase: "idle",
  failures: 0,
  ignored: 0,
  reason: null,
};

export function transition(state: ButtonState, event: ButtonEvent): ButtonState {
  switch (state.phase) {
    case "idle":
    case "error":
      if (event.type === "trigger") {
        return { ...state, phase: "loading", reason: null };
      }
      return state;

    case "loading":
      if (event.type === "resolve") {
        return { ...state, phase: "success" };
      }
      if (event.type === "reject") {
        return { ...state, phase: "error", failures: state.failures + 1, reason: event.reason };
      }
      if (event.type === "trigger") {
        return { ...state, ignored: state.ignored + 1 };
      }
      return state;

    case "success":
      if (event.type === "settle") {
        return { ...state, phase: "idle" };
      }
      if (event.type === "trigger") {
        return { ...state, ignored: state.ignored + 1 };
      }
      return state;
  }
}

/** Whether a click right now would start work. Used for aria-disabled while busy. */
export function isBusy(phase: Phase): boolean {
  return phase === "loading" || phase === "success";
}
