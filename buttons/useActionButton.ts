import { useCallback, useEffect, useReducer, useRef } from "react";
import { initialState, transition, type ButtonEvent, type ButtonState, type Phase } from "./machine";

export interface LogEntry {
  at: number;
  phase: Phase;
}

interface Options {
  /** How long the success state stays before the button goes back to idle. */
  successHoldMs?: number;
  onPhase?: (entry: LogEntry) => void;
}

/**
 * Connects the pure state machine to a real async action: starts it, aborts it on unmount,
 * and schedules the return to idle after a success.
 */
export function useActionButton(
  action: (signal: AbortSignal) => Promise<void>,
  { successHoldMs = 1400, onPhase }: Options = {},
) {
  const [state, dispatch] = useReducer(transition, initialState);

  // React batches renders, so two clicks can land before the next render. The ref runs the
  // same machine synchronously and is the one the click handler trusts; that keeps a fast
  // double click from starting two requests.
  const live = useRef<ButtonState>(initialState);
  const send = useCallback((event: ButtonEvent) => {
    live.current = transition(live.current, event);
    dispatch(event);
  }, []);

  const controller = useRef<AbortController | null>(null);

  const trigger = useCallback(() => {
    const before = live.current.phase;
    send({ type: "trigger" });
    if (before !== "idle" && before !== "error") {
      return; // counted as ignored by the machine; no second request starts
    }

    const current = new AbortController();
    controller.current = current;
    action(current.signal).then(
      () => {
        if (!current.signal.aborted) send({ type: "resolve" });
      },
      (error: unknown) => {
        if (current.signal.aborted) return;
        const reason = error instanceof Error ? error.message : "Something went wrong.";
        send({ type: "reject", reason });
      },
    );
  }, [action, send]);

  // Success is a moment, not a place: hold it long enough to read, then return to idle.
  useEffect(() => {
    if (state.phase !== "success") return;
    const timer = setTimeout(() => send({ type: "settle" }), successHoldMs);
    return () => clearTimeout(timer);
  }, [state.phase, successHoldMs, send]);

  const onPhaseRef = useRef(onPhase);
  useEffect(() => {
    onPhaseRef.current = onPhase;
  });
  // Compare with the last logged phase instead of skipping the first run: StrictMode runs
  // effects twice on mount, and the initial idle is not a change either way.
  const lastPhase = useRef<Phase>(initialState.phase);
  useEffect(() => {
    if (lastPhase.current === state.phase) return;
    lastPhase.current = state.phase;
    onPhaseRef.current?.({ at: performance.now(), phase: state.phase });
  }, [state.phase]);

  useEffect(() => () => controller.current?.abort(), []);

  return { state, trigger };
}
