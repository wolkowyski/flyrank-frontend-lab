/*
  Demo mode: a deterministic, rule-based stand-in for the model, used when no Groq key is set
  (local clones, CI, the e2e suite) or when CHAT_MODE=demo forces it. It is not AI and the UI
  says so. It plugs into streamText as a language model, so the route, the stream protocol, the
  stop button and the error path are exactly the ones Groq uses.
*/
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

// Ordered rules: the first one whose words appear in the message answers. Plain text, no markdown,
// like the system prompt asks of the real model.
const RULES: { words: readonly string[]; reply: string }[] = [
  {
    words: ["read", "book", "warm", "cozy", "cosy"],
    reply:
      "For reading, I would keep it steady and warm: a soft amber close to candlelight, with no effect at all so nothing moves at the edge of the page. Brightness around sixty percent is enough to read by without glare on the screen.",
  },
  {
    words: ["calm", "relax", "breath", "sleep", "night"],
    reply:
      "For something calm, a slow breathing blue works well: the strip fades in and out over a few seconds, like slow breathing. Keep the speed low and the brightness under forty percent so it settles the room instead of filling it.",
  },
  {
    words: ["focus", "work", "code", "study"],
    reply:
      "For focus, a cool white held still is the least distracting choice. A steady light at full brightness behind the monitor lowers the contrast between the screen and the wall, which is easier on the eyes over a long session.",
  },
  {
    words: ["party", "fun", "dance", "music"],
    reply:
      "For a party, let the strip jump between its seven built-in colors at a quick but comfortable speed. Flashing effects are capped well under three flashes a second, so it stays lively without becoming a strobe.",
  },
];

const FALLBACK =
  "Tell me the mood you want, for example warm light to read by, something calm that breathes, focus for work or a party. In demo mode I answer from a few fixed rules, so those words work best.";

/** The demo answer for a message. Pure, so the rules are tested without streaming. */
export function demoReply(message: string): string {
  const text = message.toLowerCase();
  const rule = RULES.find(({ words }) => words.some((word) => text.includes(word)));
  return `Demo mode, not AI: ${rule?.reply ?? FALLBACK}`;
}

/** Word-sized deltas, each keeping its trailing space, so joining them gives the reply back. */
export function toDeltas(reply: string): string[] {
  return reply.match(/\S+\s*/g) ?? [];
}

const USAGE = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

/**
 * A language model that streams demoReply(last user message) word by word. The pacing the user
 * sees comes from the route's smoothStream, shared with Groq; the short initial delay stands in for
 * the model's time to first token. MockLanguageModelV4 is the AI SDK's documented helper for a
 * model that answers from code.
 */
export function demoModel({ initialDelayInMs = 400, chunkDelayInMs = 0 } = {}) {
  return new MockLanguageModelV4({
    provider: "demo",
    modelId: "rules",
    doStream: async ({ prompt }) => {
      const lastUser = prompt.findLast((m) => m.role === "user");
      const text =
        lastUser?.role === "user"
          ? lastUser.content.map((part) => (part.type === "text" ? part.text : "")).join(" ")
          : "";
      const deltas = toDeltas(demoReply(text));
      return {
        stream: simulateReadableStream({
          initialDelayInMs,
          chunkDelayInMs,
          chunks: [
            { type: "text-start" as const, id: "demo" },
            ...deltas.map((delta) => ({ type: "text-delta" as const, id: "demo", delta })),
            { type: "text-end" as const, id: "demo" },
            { type: "finish" as const, finishReason: { unified: "stop" as const, raw: undefined }, usage: USAGE },
          ],
        }),
      };
    },
  });
}
