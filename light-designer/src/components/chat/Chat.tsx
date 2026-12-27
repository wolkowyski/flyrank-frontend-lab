"use client";

import { useChat } from "@ai-sdk/react";
import type { ChatStatus } from "ai";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { chatErrorText } from "../../lib/ai/errors";
import { MAX_MESSAGE_CHARS } from "../../lib/ai/limits";
import type { DesignerMessage, Scene } from "../../lib/ai/tools";
import { CheckedChatTransport } from "../../lib/ai/transport";
import { Bubble, messageText } from "./Message";
import { ToolPart, type SceneToolPart } from "./ToolPart";
import { useAutoScroll } from "./useAutoScroll";

const transport = new CheckedChatTransport<DesignerMessage>({ api: "/api/chat" });

type ChatProps = {
  /** Which engine answers (Groq or demo mode), rendered by the server at request time. */
  modelNotice: ReactNode;
  /** The tool call whose scene is on the strip preview, if any. */
  appliedSceneId: string | null;
  onApplyScene: (toolCallId: string, scene: Scene) => void;
};

/** First-run suggestions; each fills the message box. Their words match the demo mode's rules too. */
const EXAMPLES = ["Warm light to read by", "Something calm that breathes", "Focus for work", "Party lights"];

/** The page's ?sabotage= value (FE-08), for new messages only; see the README. */
function sabotageBody() {
  const sabotage = new URLSearchParams(window.location.search).get("sabotage");
  return sabotage === null ? undefined : { body: { sabotage } };
}

const isBusy = (status: ChatStatus) => status === "submitted" || status === "streaming";

const sceneCalls = (message: DesignerMessage) =>
  message.parts.filter((part): part is SceneToolPart => part.type === "tool-designScene");

/** No word and no tool call yet. */
const isEmpty = (message: DesignerMessage) => messageText(message) === "" && sceneCalls(message).length === 0;

/**
 * What a screen reader hears. The log is not a live region: NVDA with Chrome read nothing of a
 * streamed answer (FE-10). One polite status says it is answering, then reads the finished (or
 * stopped) answer once: the scenes it built, then its words. Errors speak through their own alert.
 */
function announcement(status: ChatStatus, message: DesignerMessage | undefined) {
  if (isBusy(status)) return "The designer is answering.";
  if (status !== "ready" || message?.role !== "assistant") return "";
  const scenes = sceneCalls(message).flatMap((part) =>
    part.state === "output-available" ? [`Scene ready: ${part.output.name}.`] : [],
  );
  return ["Light designer said:", ...scenes, messageText(message)].join(" ").trim();
}

export function Chat({ modelNotice, appliedSceneId, onApplyScene }: ChatProps) {
  const { messages, sendMessage, status, stop, error, regenerate } = useChat<DesignerMessage>({ transport });
  const [input, setInput] = useState("");
  const { ref, onScroll, pinned, jumpToLatest } = useAutoScroll();
  const inputId = useId();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  // Set synchronously on the first click, so a double click starts one request, not two.
  const retrying = useRef(false);

  const busy = isBusy(status);
  const last = messages.at(-1);
  // Thinking: from the moment a message is sent until the answer shows something.
  const waitingForText = busy && (last?.role !== "assistant" || isEmpty(last));

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text }, sabotageBody());
    setInput("");
    jumpToLatest();
  }

  // regenerate() resends the last user message without adding it again, and replaces a partial
  // answer that broke off.
  async function retry() {
    if (retrying.current) return;
    retrying.current = true;
    // The alert, Retry included, goes away as the message is sent again: hand the focus to the
    // button that is about to read Stop, instead of letting it fall to the page.
    submitRef.current?.focus();
    try {
      await regenerate();
    } finally {
      retrying.current = false;
    }
  }

  function fillExample(example: string) {
    setInput(example);
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line; never while an IME is composing a character.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) send(event);
  }

  return (
    <section aria-labelledby="chat-heading" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="chat-heading" className="text-(length:--step-2)">
          Conversation
        </h2>
        {modelNotice}
      </div>

      <div className="relative mt-4">
        <div
          ref={ref}
          onScroll={onScroll}
          role="log"
          aria-label="Conversation with the light designer"
          // Not live: the status below speaks for it, once per answer instead of word by word.
          aria-live="off"
          aria-busy={busy}
          // A scrollable region must take keyboard focus so it can be scrolled without a mouse
          // (axe: scrollable-region-focusable, WCAG 2.1.1).
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="h-[min(50dvh,26rem)] overflow-y-auto overscroll-contain rounded-lab border border-rule bg-sheet p-4"
        >
          {messages.length === 0 && !busy ? (
            <FirstRun onPick={fillExample} />
          ) : (
            <ol className="flex flex-col gap-4">
              {messages.map((message) => {
                const text = messageText(message);
                const calls = sceneCalls(message);
                const thinking = message === last && message.role === "assistant" && waitingForText;
                // Stopped before anything arrived: nothing to show (the server drops the empty turn too).
                if (message.role === "assistant" && isEmpty(message) && !thinking) return null;
                return (
                  <Bubble
                    key={message.id}
                    author={message.role === "user" ? "user" : "assistant"}
                    text={text}
                    thinking={thinking}
                    tools={calls.map((part) => (
                      <ToolPart
                        key={part.toolCallId}
                        part={part}
                        applied={part.toolCallId === appliedSceneId}
                        onApply={(scene) => onApplyScene(part.toolCallId, scene)}
                      />
                    ))}
                  />
                );
              })}
              {waitingForText && last?.role !== "assistant" && <Bubble author="assistant" text="" thinking />}
            </ol>
          )}
        </div>
        {!pinned && (
          <button
            type="button"
            onClick={jumpToLatest}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-ink bg-paper px-4 py-1.5 text-(length:--step--1) font-semibold shadow-sm"
          >
            Jump to latest ↓
          </button>
        )}
      </div>

      {/* <output> is a polite status region (role="status"). */}
      <output className="visually-hidden">{announcement(status, last)}</output>

      {error && (
        <ChatError
          error={error}
          failed={messages.findLast((message) => message.role === "user")}
          canRetry={status === "error"}
          onRetry={retry}
        />
      )}

      <form onSubmit={send} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor={inputId} className="font-semibold">
            Message
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={MAX_MESSAGE_CHARS}
            placeholder="Something calm that breathes, for the evening"
            className="w-full resize-none rounded-lab border border-graphite bg-surface px-3 py-2 placeholder:text-graphite"
          />
        </div>
        {/* One button that turns into Stop while an answer streams, so focus stays on it. With an
            empty box it is aria-disabled, not disabled: a disabled button drops the focus to the page
            when an answer ends or Stop is pressed (FE-10). send() ignores an empty box either way.
            Stop ignores the second click of a double click (detail 2): on a 390 px phone, Retry's
            banner closes and this button moves under the pointer, so a double-tapped Retry would
            cancel itself (FE-11, found in the mobile Safari pass). */}
        <button
          ref={submitRef}
          type={busy ? "button" : "submit"}
          onClick={busy ? (event) => event.detail <= 1 && stop() : undefined}
          aria-disabled={!busy && !input.trim()}
          className="min-h-11 min-w-24 rounded-lab bg-ink px-5 py-2 font-semibold text-paper aria-disabled:cursor-not-allowed aria-disabled:bg-graphite"
        >
          {busy ? "Stop" : "Send"}
        </button>
      </form>
    </section>
  );
}

/** The empty conversation: what to do, and ideas that fill the message box. */
function FirstRun({ onPick }: { onPick: (example: string) => void }) {
  return (
    <div>
      <p className="font-semibold">Start with a mood.</p>
      <p className="mt-1 text-graphite">
        Describe the light you want and the designer answers with a scene for the strip. Pick one to start:
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ideas to start with">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => onPick(example)}
              className="min-h-11 rounded-full border border-graphite bg-paper px-4 py-1 hover:bg-paper-deep"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type ChatErrorProps = {
  error: Error;
  /** What Retry sends again: the last message, not the whole conversation. */
  failed: DesignerMessage | undefined;
  canRetry: boolean;
  onRetry: () => void;
};

function ChatError({ error, failed, canRetry, onRetry }: ChatErrorProps) {
  return (
    <div
      role="alert"
      className="chat-error mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-danger bg-paper-deep px-4 py-3"
    >
      <div className="min-w-0 flex-1">
        <p>
          <span className="font-semibold text-danger">The designer could not answer.</span> {chatErrorText(error)}
        </p>
        {failed && (
          <p className="mt-1 line-clamp-2 break-words text-graphite">
            Retry sends your last message again: “{messageText(failed)}”
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={!canRetry}
        className="min-h-11 rounded-lab border border-ink px-4 py-1 font-semibold disabled:border-graphite disabled:text-graphite"
      >
        Retry message
      </button>
    </div>
  );
}
