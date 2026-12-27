/*
  Demo mode: a deterministic, rule-based stand-in for the model, used when no Groq key is set
  (local clones, CI, the e2e suite) or when CHAT_MODE=demo forces it. It is not AI and the UI
  says so. It plugs into streamText as a language model, so the route, the stream protocol, the
  stop button, the scene tool and the error path are exactly the ones Groq uses.
*/
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { SceneInput } from "./tools";

// Ordered rules: the first one whose words appear in the message answers. Whole words, so "get ready
// for a party" is a party and not a light to read by. The rule first calls the designScene tool with
// its scene, then writes its reply. Plain text, no markdown, like the system
// prompt asks of the real model.
const RULES: { words: RegExp; scene: SceneInput; reply: string }[] = [
  {
    // Valid for the tool's schema, but a cross fade with one color cannot be built: the tool fails
    // on purpose, so anyone can see the designed error state.
    words: /\bbroken\b/i,
    scene: { name: "Broken fade", mode: "crossFade", color: "#ff8800", speed: 40, brightness: 80 },
    reply:
      "You asked for a broken scene, so I sent a cross fade with only one color and the tool refused it. That is the error state. Ask for any other light to see a working scene.",
  },
  {
    words: /\b(sun(set|rise)s?|fad(es?|ing)|gradient)\b/i,
    scene: {
      name: "Sunset loop",
      mode: "crossFade",
      color: "#ff7a3c",
      secondColor: "#7b4dff",
      speed: 30,
      brightness: 70,
    },
    reply:
      "For a sunset, a slow cross fade from orange to violet. This strip can only fade between its own red, green and blue, so what you see goes from red to blue and back. The card shows both.",
  },
  {
    words: /\b(read(s|ing)?|books?|warm(er|th)?|co[sz]y)\b/i,
    scene: { name: "Warm reading", mode: "direct", color: "#ffb347", speed: 0, brightness: 60 },
    reply:
      "For reading, I would keep it steady and warm: a soft amber close to candlelight, with no effect at all so nothing moves at the edge of the page. Brightness around sixty percent is enough to read by without glare on the screen.",
  },
  {
    words: /\b(calm(er|ing)?|relax(ed|ing)?|breath(es?|ing)?|sleep(y|ing)?|(to|mid)?night)\b/i,
    scene: { name: "Calm breathing", mode: "breathing", color: "#0000ff", speed: 20, brightness: 35 },
    reply:
      "For something calm, a slow breathing blue works well: the strip fades in and out over a few seconds, like slow breathing. Keep the speed low and the brightness under forty percent so it settles the room instead of filling it.",
  },
  {
    words: /\b(focus(ed)?|(home)?work(ing)?|cod(e|ing)|study(ing)?)\b/i,
    scene: { name: "Focus white", mode: "direct", color: "#ffffff", speed: 0, brightness: 100 },
    reply:
      "For focus, a cool white held still is the least distracting choice. A steady light at full brightness behind the monitor lowers the contrast between the screen and the wall, which is easier on the eyes over a long session.",
  },
  {
    words: /\b(party|fun|danc(e|ing)|music)\b/i,
    scene: { name: "Party jump", mode: "jump7", color: "#ff0000", speed: 70, brightness: 100 },
    reply:
      "For a party, let the strip jump between its seven built-in colors at a quick but comfortable speed. Flashing effects are capped well under three flashes a second, so it stays lively without becoming a strobe.",
  },
];

const FALLBACK =
  "Tell me the mood you want, for example warm light to read by, something calm that breathes, focus for work or a party. In demo mode I answer from a few fixed rules, so those words work best.";

const ruleFor = (message: string) => RULES.find(({ words }) => words.test(message));

/** The demo answer for a message. Pure, so the rules are tested without streaming. */
export function demoReply(message: string): string {
  return `Demo mode, not AI: ${ruleFor(message)?.reply ?? FALLBACK}`;
}

/** The scene the demo designs for a message, if a rule matches. */
export const demoScene = (message: string): SceneInput | undefined => ruleFor(message)?.scene;

/** Word-sized deltas, each keeping its trailing space, so joining them gives the reply back. */
export function toDeltas(reply: string): string[] {
  return reply.match(/\S+\s*/g) ?? [];
}

const USAGE = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

/**
 * The tool call's input arrives in slices, like a model writing JSON, so "designing" is visible.
 * Takes the JSON text itself, so the sabotage can send a malformed one.
 */
export function toolCallChunks(toolCallId: string, input: string) {
  return [
    { type: "tool-input-start" as const, id: toolCallId, toolName: "designScene" },
    ...(input.match(/.{1,16}/g) ?? []).map((delta) => ({ type: "tool-input-delta" as const, id: toolCallId, delta })),
    { type: "tool-input-end" as const, id: toolCallId },
    { type: "tool-call" as const, toolCallId, toolName: "designScene", input },
    { type: "finish" as const, finishReason: { unified: "tool-calls" as const, raw: undefined }, usage: USAGE },
  ];
}

export function textChunks(reply: string) {
  return [
    { type: "text-start" as const, id: "demo" },
    ...toDeltas(reply).map((delta) => ({ type: "text-delta" as const, id: "demo", delta })),
    { type: "text-end" as const, id: "demo" },
    { type: "finish" as const, finishReason: { unified: "stop" as const, raw: undefined }, usage: USAGE },
  ];
}

/**
 * A language model that answers from the rules in two steps, like a model with tools: first it calls
 * designScene with the rule's scene, then, once the tool result is in the prompt, it streams
 * demoReply(last user message) word by word. The text's pacing comes from the route's smoothStream,
 * shared with Groq; the tool input's from toolChunkDelayInMs. The initial delay stands in for the
 * model's time to first token. MockLanguageModelV4 is the AI SDK's documented helper for a model
 * that answers from code.
 */
export function demoModel({ initialDelayInMs = 400, chunkDelayInMs = 0, toolChunkDelayInMs = 80 } = {}) {
  return new MockLanguageModelV4({
    provider: "demo",
    modelId: "rules",
    doStream: async ({ prompt }) => {
      const lastUser = prompt.findLast((m) => m.role === "user");
      const text =
        lastUser?.role === "user"
          ? lastUser.content.map((part) => (part.type === "text" ? part.text : "")).join(" ")
          : "";
      const scene = demoScene(text);
      const callsTool = scene !== undefined && prompt.at(-1)?.role !== "tool";
      return {
        stream: simulateReadableStream({
          initialDelayInMs,
          chunkDelayInMs: callsTool ? toolChunkDelayInMs : chunkDelayInMs,
          // The prompt grows every turn, so its length gives each call its own id.
          chunks: [
            ...(callsTool
              ? toolCallChunks(`demo-${prompt.length}`, JSON.stringify(scene))
              : textChunks(demoReply(text))),
          ],
        }),
      };
    },
  });
}
