import { isStepCount, streamText, toUIMessageStream, type UIMessageChunk } from "ai";
import { describe, expect, it } from "vitest";
import { chatErrorMessage, SCENE_ERRORS } from "./errors";
import { cutMidstream, isSabotage, unreadableToolModel } from "./sabotage";
import { tools } from "./tools";

describe("isSabotage", () => {
  it("accepts only the three named failures", () => {
    for (const value of ["midstream", "429", "badjson"]) expect(isSabotage(value)).toBe(true);
    for (const value of ["", "MIDSTREAM", "500", "429 ", null, undefined, 429, ["429"]]) {
      expect(isSabotage(value)).toBe(false);
    }
  });
});

const delta = (text: string): UIMessageChunk => ({ type: "text-delta", id: "t", delta: text });

/** Runs chunks through the cut and returns what got through and how the stream ended. */
async function throughCut(chunks: UIMessageChunk[], words: number) {
  const reader = new ReadableStream<UIMessageChunk>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  })
    .pipeThrough(cutMidstream(words))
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

const texts = (chunks: UIMessageChunk[]) => chunks.flatMap((c) => (c.type === "text-delta" ? [c.delta] : []));

describe("cutMidstream", () => {
  it("lets the first words through, then breaks the stream instead of ending it", async () => {
    const words = ["one ", "two ", "three ", "four ", "five "].map(delta);
    const { passed, error } = await throughCut([{ type: "start" }, { type: "text-start", id: "t" }, ...words], 3);
    expect(texts(passed)).toEqual(["one ", "two ", "three "]);
    expect(error).toBeInstanceOf(Error);
  });

  it("breaks the stream before its finish when the answer is shorter than the limit", async () => {
    const { passed, error } = await throughCut([delta("only "), { type: "finish" }], 3);
    expect(texts(passed)).toEqual(["only "]);
    expect(passed.some((c) => c.type === "finish")).toBe(false);
    expect(error).toBeInstanceOf(Error);
  });
});

describe("unreadableToolModel", () => {
  it("sends the scene tool malformed JSON, which ends in the designed tool error, and still answers", async () => {
    const result = streamText({
      model: unreadableToolModel({ delayInMs: 0 }),
      tools,
      stopWhen: isStepCount(2),
      messages: [{ role: "user", content: "warm light to read by" }],
    });
    const chunks: UIMessageChunk[] = [];
    for await (const chunk of toUIMessageStream({ stream: result.stream, onError: chatErrorMessage })) {
      chunks.push(chunk);
    }
    const failed = chunks.find((c) => c.type === "tool-input-error" || c.type === "tool-output-error");
    expect(failed && "errorText" in failed && failed.errorText).toBe(SCENE_ERRORS.unreadableInput);
    expect(chunks.some((c) => c.type === "tool-output-available")).toBe(false);
    expect(chunks.some((c) => c.type === "text-delta")).toBe(true);
  });
});
