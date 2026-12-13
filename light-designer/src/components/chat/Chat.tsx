"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { CHAT_ERROR_MESSAGES } from "../../lib/ai/errors";
import type { DesignerMessage, Scene } from "../../lib/ai/tools";
import { Bubble, messageText } from "./Message";
import { ToolPart, type SceneToolPart } from "./ToolPart";
import { useAutoScroll } from "./useAutoScroll";

const transport = new DefaultChatTransport({ api: "/api/chat" });

type ChatProps = {
  /** Which engine answers (Groq or demo mode), rendered by the server at request time. */
  modelNotice: ReactNode;
  /** The tool call whose scene is on the strip preview, if any. */
  appliedSceneId: string | null;
  onApplyScene: (toolCallId: string, scene: Scene) => void;
};

const sceneCalls = (message: DesignerMessage) =>
  message.parts.filter((part): part is SceneToolPart => part.type === "tool-designScene");

export function Chat({ modelNotice, appliedSceneId, onApplyScene }: ChatProps) {
  const { messages, sendMessage, status, stop, error, regenerate } = useChat<DesignerMessage>({ transport });
  const [input, setInput] = useState("");
  const { ref, onScroll, pinned, jumpToLatest } = useAutoScroll();
  const inputId = useId();

  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  // Thinking: from the moment a message is sent until the answer shows something, a word or a tool call.
  const waitingForText =
    busy && (last?.role !== "assistant" || (messageText(last) === "" && sceneCalls(last).length === 0));

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
    jumpToLatest();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line; never while an IME is composing a character.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) send(event);
  }

  return (
    <section aria-labelledby="chat-heading" className="mt-10">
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
          // Busy while an answer streams, so screen readers read the finished answer once.
          aria-busy={busy}
          // A scrollable region must take keyboard focus so it can be scrolled without a mouse
          // (axe: scrollable-region-focusable, WCAG 2.1.1).
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="h-[min(50dvh,26rem)] overflow-y-auto overscroll-contain border border-rule bg-paper p-4"
        >
          {messages.length === 0 && !busy ? (
            <p className="text-graphite">No messages yet. Describe the light you want, like warm light to read by.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {messages.map((message) => {
                const text = messageText(message);
                const calls = sceneCalls(message);
                const thinking = message === last && message.role === "assistant" && waitingForText;
                // Stopped before anything arrived: nothing to show (the server drops the empty turn too).
                if (message.role === "assistant" && !text && !thinking && calls.length === 0) return null;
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
            className="absolute bottom-3 left-1/2 -translate-x-1/2 border border-ink bg-paper px-3 py-1 text-(length:--step--1) font-semibold shadow-sm"
          >
            Jump to latest ↓
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-danger bg-paper-deep px-4 py-3"
        >
          <p>
            <span className="font-semibold text-danger">The designer could not answer.</span>{" "}
            {CHAT_ERROR_MESSAGES.includes(error.message) ? error.message : "Check your connection and try again."}
          </p>
          <button type="button" onClick={() => regenerate()} className="border border-ink px-3 py-1 font-semibold">
            Retry
          </button>
        </div>
      )}

      <form onSubmit={send} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor={inputId} className="font-semibold">
            Message
          </label>
          <textarea
            id={inputId}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Something calm that breathes, for the evening"
            className="w-full resize-none border border-ink bg-paper px-3 py-2 placeholder:text-graphite"
          />
        </div>
        {/* One button that turns into Stop while an answer streams, so focus stays on it. */}
        <button
          type={busy ? "button" : "submit"}
          onClick={busy ? () => stop() : undefined}
          disabled={!busy && !input.trim()}
          className="min-h-11 min-w-24 bg-ink px-5 py-2 font-semibold text-paper disabled:bg-graphite"
        >
          {busy ? "Stop" : "Send"}
        </button>
      </form>
    </section>
  );
}
