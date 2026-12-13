/*
  Sabotage on request (FE-08): ?sabotage= on the page makes one new message fail in a real way,
  without calling the provider. How it travels and why is in the README ("Sabotage on the live URL").
*/
import { simulateReadableStream, type UIMessageChunk } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { demoModel, textChunks, toolCallChunks } from "./demo";

export const SABOTAGES = [
  // The answer starts streaming, then the connection breaks.
  "midstream",
  // The route answers HTTP 429 before any model is called.
  "429",
  // The scene tool receives malformed JSON from the model.
  "badjson",
] as const;

export type Sabotage = (typeof SABOTAGES)[number];

export const isSabotage = (value: unknown): value is Sabotage => (SABOTAGES as readonly unknown[]).includes(value);

/** The model that answers a sabotaged request; 429 never gets this far. */
export const sabotageModel = (sabotage: Exclude<Sabotage, "429">) =>
  sabotage === "badjson" ? unreadableToolModel() : demoModel();

/**
 * midstream: lets the first `words` text deltas through, then errors the stream, which aborts the
 * HTTP response without its last chunk. It errors before the answer's "finish" too, so a short
 * answer never gets through whole: a stream that closes cleanly reads as finished in useChat.
 */
export function cutMidstream(words = 8) {
  let sent = 0;
  const cut = (controller: TransformStreamDefaultController<UIMessageChunk>) =>
    controller.error(new Error("Sabotage: connection cut mid-stream"));
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    transform(chunk, controller) {
      if (chunk.type === "finish") return cut(controller);
      controller.enqueue(chunk);
      if (chunk.type === "text-delta" && ++sent >= words) cut(controller);
    },
    flush: cut,
  });
}

// A scene cut off mid-object, as a model's output can be when its generation breaks.
const MALFORMED_SCENE = '{"name":"Warm reading","mode":"direct","color":"#ffb3';

const UNREADABLE_REPLY =
  "Sabotage, not AI: the scene arrived as broken JSON, so the app built nothing. Send your message again for a new one.";

/**
 * badjson: a model that calls the scene tool with malformed JSON, then, once the SDK has turned
 * that into a tool error, says so. Same two steps and pacing as the demo model.
 */
export function unreadableToolModel({ delayInMs = 400 } = {}) {
  return new MockLanguageModelV4({
    provider: "sabotage",
    modelId: "badjson",
    doStream: async ({ prompt }) => {
      const afterTool = prompt.at(-1)?.role === "tool";
      return {
        stream: simulateReadableStream({
          initialDelayInMs: delayInMs,
          chunkDelayInMs: afterTool ? 0 : delayInMs / 5,
          // Spread: the two helpers return different chunk unions, and the stream takes one array.
          chunks: [
            ...(afterTool ? textChunks(UNREADABLE_REPLY) : toolCallChunks(`badjson-${prompt.length}`, MALFORMED_SCENE)),
          ],
        }),
      };
    },
  });
}
