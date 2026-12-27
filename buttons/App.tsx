import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ActionButton } from "./ActionButton";
import { fakeRequest, type Outcome } from "./fakeRequest";
import type { Phase } from "./machine";
import { PhaseMap } from "./PhaseMap";
import { useActionButton, type LogEntry } from "./useActionButton";
import { LabPage } from "../src/Frame";

interface Row {
  id: number;
  button: "Send" | "Deploy";
  phase: Phase;
  at: number;
}

const OUTCOMES: { value: Outcome; label: string; hint: string }[] = [
  { value: "random", label: "Random", hint: "fails 1 time in 5, like the brief asks" },
  { value: "succeed", label: "Always succeed", hint: "" },
  { value: "fail", label: "Always fail", hint: "" },
];

const SendIcon = (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path
      d="M3 10h11M10 4.5L15.5 10 10 15.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const DeployIcon = (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path
      d="M10 15.5V4.5M5 9.5l5-5 5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function App() {
  const [outcome, setOutcome] = useState<Outcome>("random");
  const [draft, setDraft] = useState("Can you summarize the last deploy?");
  const [messages, setMessages] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  const nextRow = useRef(0);
  const draftId = useId();

  const log = useCallback(
    (button: Row["button"]) => (entry: LogEntry) => {
      setRows((current) =>
        [{ id: nextRow.current++, button, phase: entry.phase, at: entry.at - start.current }, ...current].slice(0, 12),
      );
    },
    [],
  );

  const sendAction = useCallback(
    async (signal: AbortSignal) => {
      const text = draft.trim();
      await fakeRequest({ outcome, signal });
      setMessages((current) => [...current, text]);
      // Only if it is still the message that was sent: what was typed meanwhile is the next one.
      setDraft((current) => (current === draft ? "" : current));
    },
    [draft, outcome],
  );
  const deployAction = useCallback(
    (signal: AbortSignal) => fakeRequest({ outcome, signal, minDelayMs: 1200, maxDelayMs: 2400 }),
    [outcome],
  );

  const send = useActionButton(sendAction, { onPhase: log("Send") });
  const deploy = useActionButton(deployAction, { onPhase: log("Deploy"), successHoldMs: 1800 });

  return (
    <LabPage piece="buttons">
      <main id="main" className="page">
        <div className="intro">
          <h1>Buttons with a brain</h1>
          <p>
            Two buttons that say what they are doing at every moment: idle, hover, pressed, working, done or failed.
            Click them as fast as you like; a click that arrives while they work is dropped, not queued. Turn on reduced
            motion in your system settings and the movement goes away while every state stays visible.
          </p>
        </div>

        <fieldset className="outcome">
          <legend>Next request</legend>
          {OUTCOMES.map((o) => (
            <label key={o.value} className="outcome-option">
              <input
                type="radio"
                name="outcome"
                value={o.value}
                checked={outcome === o.value}
                onChange={() => setOutcome(o.value)}
              />
              <span>
                {o.label}
                {o.hint ? <span className="outcome-hint">{o.hint}</span> : null}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="stage">
          <section className="demo" aria-labelledby="chat-title">
            <h2 id="chat-title">Chat composer</h2>
            <ol className="messages" aria-label="Sent messages">
              {messages.length === 0 ? (
                <li className="messages-empty">Nothing sent yet. Press Send to post the message below.</li>
              ) : (
                messages.map((m, i) => <li key={i}>{m}</li>)
              )}
            </ol>
            <label htmlFor={draftId} className="field-label">
              Message
            </label>
            <textarea
              id={draftId}
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                // Shift+Enter adds a line; while an input method composes text, Enter belongs to it.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                if (draft.trim()) send.trigger();
              }}
            />
            <div className="demo-actions">
              <ActionButton
                phase={send.state.phase}
                failures={send.state.failures}
                onTrigger={send.trigger}
                icon={SendIcon}
                disabledReason={draft.trim() ? undefined : "Write a message first."}
                labels={{ idle: "Send", loading: "Sending", success: "Sent", error: "Retry" }}
                announcements={{
                  idle: "",
                  loading: "Sending your message.",
                  success: "Message sent.",
                  error: `The message was not sent. ${send.state.reason ?? ""} Press Retry to send it again.`,
                }}
              />
              <p className="ignored" aria-live="off">
                Clicks dropped while busy: <strong>{send.state.ignored}</strong>
              </p>
            </div>
            <PhaseMap phase={send.state.phase} />
          </section>

          <section className="demo" aria-labelledby="deploy-title">
            <h2 id="deploy-title">Deploy preview</h2>
            <p className="demo-copy">
              Same motion language, different job. Durations are a little longer because a deploy is slower and the
              result matters more.
            </p>
            <div className="demo-actions">
              <ActionButton
                tone="backend"
                phase={deploy.state.phase}
                failures={deploy.state.failures}
                onTrigger={deploy.trigger}
                icon={DeployIcon}
                labels={{ idle: "Deploy", loading: "Deploying", success: "Deployed", error: "Retry deploy" }}
                announcements={{
                  idle: "",
                  loading: "Deploying the preview.",
                  success: "Preview deployed.",
                  error: `The deploy failed. ${deploy.state.reason ?? ""} Press Retry deploy to try again.`,
                }}
              />
              <p className="ignored" aria-live="off">
                Clicks dropped while busy: <strong>{deploy.state.ignored}</strong>
              </p>
            </div>
            <PhaseMap phase={deploy.state.phase} />
          </section>

          <section className="log" aria-labelledby="log-title">
            <h2 id="log-title">State log</h2>
            <p className="demo-copy">Every phase change, newest first, in milliseconds since the page loaded.</p>
            {rows.length === 0 ? (
              <p className="log-empty">Press a button and its states will show up here.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Button</th>
                    <th scope="col">Phase</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{Math.round(r.at).toLocaleString("en-US")} ms</td>
                      <td>{r.button}</td>
                      <td>
                        <span className="phase-tag" data-phase={r.phase}>
                          {r.phase}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </main>
    </LabPage>
  );
}
