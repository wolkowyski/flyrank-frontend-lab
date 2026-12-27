import type { UIMessage } from "ai";
import type { ReactNode } from "react";

/** The text of a message: its text parts in order. Tool calls render on their own (ToolPart). */
export function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

type BubbleProps = {
  author: "user" | "assistant";
  text: string;
  thinking?: boolean;
  /** The assistant's tool calls, drawn above its text. */
  tools?: ReactNode;
};

/**
 * One turn of the conversation. The assistant's thinking indicator and its first words share the
 * same grid cell and cross-fade, so the hand-off from "thinking" to text never flickers or jumps.
 */
export function Bubble({ author, text, thinking = false, tools }: BubbleProps) {
  if (author === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[85%] rounded-lab bg-ink px-4 py-3 text-paper">
          <p className="visually-hidden">You said:</p>
          <p className="whitespace-pre-wrap break-words">{text}</p>
        </div>
      </li>
    );
  }
  return (
    <li className="flex justify-start">
      {/* A fixed width, so the bubble and its scene card do not widen word by word as text streams in. */}
      <div className="w-[85%] border-l-4 border-violet bg-paper-deep px-4 py-3">
        <p className="visually-hidden">Light designer said:</p>
        {tools}
        {(text || thinking) && (
          <div className="grid">
            {/* Fades out, then turns invisible (visibility switches at the end of the transition). */}
            <p
              className={`col-start-1 row-start-1 text-graphite transition-[opacity,visibility] duration-200 motion-reduce:transition-none ${thinking ? "visible opacity-100" : "invisible opacity-0"}`}
            >
              Thinking
              <span className="thinking-dots" aria-hidden="true" />
            </p>
            <p
              className={`col-start-1 row-start-1 whitespace-pre-wrap break-words transition-opacity duration-200 motion-reduce:transition-none ${thinking ? "opacity-0" : "opacity-100"}`}
            >
              {text}
            </p>
          </div>
        )}
      </div>
    </li>
  );
}
