/*
  The chat's model setup, in one module (FE-06): which model answers, the system prompt, the
  provider options and, since FE-07, the tools and how many steps a turn may take. Server-only: it is imported by the /api/chat route handler, never by a client
  component, so GROQ_API_KEY stays on the server. @ai-sdk/groq reads the key from process.env by
  itself; this app never reads, logs or forwards its value.
*/
import { groq, type GroqLanguageModelChatOptions } from "@ai-sdk/groq";
import { isStepCount, smoothStream, tool } from "ai";
import type { ChatMode } from "../env";
import { demoModel } from "./demo";
import { buildScene, designScene, tools } from "./tools";

/**
 * Groq's free tier, no billing. gpt-oss-20b is a small open-weight model from OpenAI with tool
 * calling (FE-07 needs it) and very fast first tokens on Groq.
 */
export const MODEL_ID = "openai/gpt-oss-20b";

/** What the chat screen says is answering. */
export const MODEL_LABEL: Record<ChatMode, string> = {
  groq: "gpt-oss-20b on Groq",
  demo: "Demo mode: fixed rules, not AI",
};

// Plain text only: the chat renders text as it streams, and half-finished markdown (an unclosed
// ** or list) would show as stray symbols mid-stream.
export const SYSTEM_PROMPT = `You are Light designer, a lighting assistant for one LED strip mounted behind a computer monitor.
The strip shows one color at a time, or one of its built-in effects: steady, breathing, flashing, jumping between colors or cross-fading between two colors. A cross fade only runs between its own red, green and blue: it shows the two closest to the colors you pick, and the card says so. Pick colors that suit the mood once shown: for a sunset, orange and violet, which it shows as red and blue. Speed and brightness go from 0 to 100.
When someone describes a mood or an activity, call the designScene tool once with a scene for it. The app shows the scene to the person as a card, so do not repeat its settings: after the tool answers, say in one or two sentences why the light fits, and name only the colors the strip really shows. If the tool fails, explain the problem in one sentence and suggest what to ask instead.
Keep answers short, at most about 60 words. Write plain text only: no markdown, no lists, no headings, no asterisks.
If a request has nothing to do with light, say briefly that you only design light for the strip.`;

export const PROVIDER_OPTIONS = {
  groq: {
    // gpt-oss reasons before answering. Low effort keeps the wait before the first token short;
    // the reasoning itself is not sent to the browser (see the route).
    reasoningEffort: "low",
  } satisfies GroqLanguageModelChatOptions,
};

/**
 * Groq is fast enough to deliver a whole short answer in a few dozen milliseconds, which reads as
 * a jump, not a stream. smoothStream re-times the same deltas to one word every 30 ms, so the text
 * builds up visibly and Stop has something to stop. It applies to demo mode too, so both pace alike.
 */
export const STREAM_TRANSFORM = smoothStream({ delayInMs: 30, chunking: "word" });

export function chatModel(mode: ChatMode) {
  return mode === "groq" ? groq(MODEL_ID) : demoModel();
}

/** Two steps: the tool call, then a sentence about its result. */
export const STOP_WHEN = isStepCount(2);

/**
 * The tool runs in a millisecond, so "building the scene" would only flash by. Demo mode, which is
 * what a reviewer without a key sees, holds that state briefly so every tool state can be seen.
 */
const DEMO_TOOL_DELAY_MS = 600;

export function chatTools(mode: ChatMode) {
  if (mode === "groq") return tools;
  return {
    designScene: tool({
      ...designScene,
      execute: async (input) => {
        await new Promise((resolve) => setTimeout(resolve, DEMO_TOOL_DELAY_MS));
        return buildScene(input);
      },
    }),
  };
}
