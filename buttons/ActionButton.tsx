import { useId, type ReactNode } from "react";
import { isBusy, type Phase } from "./machine";

export interface ActionLabels {
  idle: string;
  loading: string;
  success: string;
  error: string;
}

export interface ActionButtonProps {
  phase: Phase;
  labels: ActionLabels;
  /** What a screen reader hears for each phase; a short sentence, not the button label. */
  announcements: Record<Phase, string>;
  /** Bumped on each failure so the shake replays even when two errors come in a row. */
  failures: number;
  onTrigger: () => void;
  /** Disabled for a reason the user can fix (empty input). Not used while busy. */
  disabledReason?: string;
  icon?: ReactNode;
  tone?: "frontend" | "backend";
}

const PHASES: Phase[] = ["idle", "loading", "success", "error"];

export function ActionButton({
  phase,
  labels,
  announcements,
  failures,
  onTrigger,
  disabledReason,
  icon,
  tone = "frontend",
}: ActionButtonProps) {
  const busy = isBusy(phase);
  const disabled = disabledReason !== undefined && !busy;
  const id = useId();
  const reasonId = disabled ? `${id}-reason` : undefined;

  return (
    <span className="action">
      <button
        type="button"
        className="action-button"
        data-phase={phase}
        data-tone={tone}
        // aria-disabled instead of disabled: a disabled button drops focus, and a keyboard user
        // who just pressed Enter should stay on the button while it works.
        aria-disabled={busy || disabled}
        aria-describedby={reasonId}
        onClick={() => {
          if (!disabled) onTrigger();
        }}
      >
        {/* One colored layer per phase; switching phases cross-fades their opacity. */}
        <span className="action-fill" aria-hidden="true">
          {PHASES.map((p) => (
            <span key={p} className="action-layer" data-layer={p} data-on={p === phase} />
          ))}
        </span>

        {/* Shake lives on its own wrapper; the key restarts it on every new failure. */}
        <span
          className="action-shake"
          key={phase === "error" ? `error-${failures}` : "still"}
          data-shake={phase === "error"}
        >
          <span className="action-labels">
            {PHASES.map((p) => (
              <span key={p} className="action-label" data-on={p === phase} aria-hidden={p !== phase}>
                <PhaseIcon phase={p} icon={icon} />
                <span>{labels[p]}</span>
              </span>
            ))}
          </span>
        </span>
      </button>
      {disabled ? (
        <span className="action-reason" id={reasonId}>
          {disabledReason}
        </span>
      ) : null}
      {/* <output> is a polite live region by default: phase changes are read without stealing focus. */}
      <output className="visually-hidden">{phase === "idle" ? "" : announcements[phase]}</output>
    </span>
  );
}

function PhaseIcon({ phase, icon }: { phase: Phase; icon?: ReactNode }) {
  switch (phase) {
    case "idle":
      return icon ? <span className="action-icon">{icon}</span> : null;
    case "loading":
      return <span className="action-spinner" aria-hidden="true" />;
    case "success":
      return (
        <svg className="action-check" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M4.5 10.5l3.5 3.5 7.5-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "error":
      return (
        <svg className="action-retry" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M15.5 9.5a5.5 5.5 0 1 1-1.7-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M14.5 2.5v3.4h-3.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
