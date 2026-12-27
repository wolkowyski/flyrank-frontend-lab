import { isStepCount, streamText, toUIMessageStream, type UIMessageChunk } from "ai";
import { describe, expect, it } from "vitest";
import { demoModel, demoReply, demoScene, toDeltas } from "./demo";
import { chatErrorMessage, SCENE_ERRORS } from "./errors";
import type { Scene } from "../scene";
import { tools } from "./tools";

describe("demoReply", () => {
  it.each([
    ["Warm light to read by", "amber"],
    ["something CALM that breathes", "breathing blue"],
    ["I need to focus on work", "cool white"],
    ["party time", "seven built-in colors"],
    ["a sunset that fades slowly", "red to blue"],
    ["get ready for a party", "seven built-in colors"], // "ready" is not "read"
    ["homework tonight", "breathing blue"], // two rules match, the first one answers
  ])("answers %j from its rule", (message, expected) => {
    expect(demoReply(message)).toContain(expected);
  });

  it("says it is not AI, whatever it answers", () => {
    for (const message of ["read", "hello", ""]) {
      expect(demoReply(message)).toMatch(/^Demo mode, not AI: /);
    }
  });

  it("explains which words work when no rule matches", () => {
    expect(demoReply("what is the capital of France?")).toContain("fixed rules");
  });
});

describe("toDeltas", () => {
  it("splits into words that join back into the same text", () => {
    const text = "Demo mode, not AI:  two  spaces stay.";
    const deltas = toDeltas(text);
    expect(deltas.length).toBeGreaterThan(3);
    expect(deltas.join("")).toBe(text);
  });
});

describe("demoModel", () => {
  it("streams the reply to the last user message in several deltas through streamText", async () => {
    const result = streamText({
      model: demoModel({ initialDelayInMs: 0, toolChunkDelayInMs: 0 }),
      tools,
      stopWhen: isStepCount(2),
      messages: [
        { role: "user", content: "party" },
        { role: "assistant", content: "Sure." },
        { role: "user", content: "now something calm" },
      ],
    });
    const deltas: string[] = [];
    for await (const part of result.stream) {
      if (part.type === "text-delta") deltas.push(part.text);
    }
    expect(deltas.length).toBeGreaterThan(10);
    expect(deltas.join("")).toBe(demoReply("now something calm"));
  });
});

/** The UI message chunks the route sends for one user message, through the real tool. */
async function uiChunks(message: string) {
  const result = streamText({
    model: demoModel({ initialDelayInMs: 0, toolChunkDelayInMs: 0 }),
    tools,
    stopWhen: isStepCount(2),
    messages: [{ role: "user", content: message }],
  });
  const chunks: UIMessageChunk[] = [];
  for await (const chunk of toUIMessageStream({ stream: result.stream, onError: chatErrorMessage })) {
    chunks.push(chunk);
  }
  return chunks;
}

const toolTypes = (chunks: UIMessageChunk[]) =>
  chunks.map((c) => c.type).filter((type, i, all) => type.startsWith("tool-") && type !== all[i - 1]);

describe("demoModel with the scene tool", () => {
  it("streams the tool input, runs the tool, then writes its reply", async () => {
    const chunks = await uiChunks("warm light to read by");
    expect(toolTypes(chunks)).toEqual([
      "tool-input-start",
      "tool-input-delta",
      "tool-input-available",
      "tool-output-available",
    ]);
    const input = chunks.find((c) => c.type === "tool-input-available");
    expect(input?.type === "tool-input-available" && input.input).toEqual(demoScene("read"));
    const output = chunks.find((c) => c.type === "tool-output-available");
    expect(output?.type === "tool-output-available" && (output.output as Scene).name).toBe("Warm reading");

    const lastTool = chunks.findLastIndex((c) => c.type.startsWith("tool-"));
    const text = chunks.flatMap((c, i) => (c.type === "text-delta" && i > lastTool ? [c.delta] : [])).join("");
    expect(text).toBe(demoReply("warm light to read by"));
  });

  it("ends a broken scene in a tool error with the designed message, and still answers", async () => {
    const chunks = await uiChunks("show me a broken scene");
    expect(toolTypes(chunks)).toEqual([
      "tool-input-start",
      "tool-input-delta",
      "tool-input-available",
      "tool-output-error",
    ]);
    const error = chunks.find((c) => c.type === "tool-output-error");
    expect(error?.type === "tool-output-error" && error.errorText).toBe(SCENE_ERRORS.crossFadeNeedsTwoColors);
    expect(chunks.some((c) => c.type === "text-delta")).toBe(true);
  });

  it("answers without the tool when no rule matches", async () => {
    const chunks = await uiChunks("what is the capital of France?");
    expect(toolTypes(chunks)).toEqual([]);
  });
});
