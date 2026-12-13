import type { UIMessageChunk } from "ai";
import { describe, expect, it } from "vitest";
import { requireFinish } from "./transport";

const words: UIMessageChunk[] = [
  { type: "start" },
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta: "For reading, " },
];

/** Runs chunks that then close cleanly through the check; returns what got through and the error. */
async function through(chunks: UIMessageChunk[], abortSignal?: AbortSignal) {
  const reader = new ReadableStream<UIMessageChunk>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  })
    .pipeThrough(requireFinish(abortSignal))
    .getReader();
  const passed: UIMessageChunk[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return { passed, error: undefined };
      passed.push(value);
    }
  } catch (error) {
    return { passed, error };
  }
}

describe("requireFinish", () => {
  it("errors a stream that closes before its finish, after passing the words that arrived", async () => {
    const { passed, error } = await through(words);
    expect(passed).toEqual(words);
    expect(error).toBeInstanceOf(Error);
  });

  it("lets a finished answer end normally", async () => {
    const { error } = await through([...words, { type: "text-end", id: "t" }, { type: "finish" }]);
    expect(error).toBeUndefined();
  });

  it("leaves a streamed error to the route's own sentence", async () => {
    const { error } = await through([...words, { type: "error", errorText: "The model could not answer." }]);
    expect(error).toBeUndefined();
  });

  it("does not call a close after Stop a cut", async () => {
    const stop = new AbortController();
    stop.abort();
    const { error } = await through(words, stop.signal);
    expect(error).toBeUndefined();
  });
});
