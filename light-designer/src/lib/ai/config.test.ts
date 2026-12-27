import { convertToModelMessages, streamText } from "ai";
import { describe, expect, it } from "vitest";
import { chatTools, STOP_WHEN } from "./config";
import { demoModel } from "./demo";
import { buildScene, noteForModel, type DesignerMessage, type SceneInput } from "./tools";

const input: SceneInput = {
  name: "Sunset loop",
  mode: "crossFade",
  color: "#ff7a3c",
  secondColor: "#7b4dff",
  speed: 30,
  brightness: 70,
};
const note = { type: "text", value: noteForModel(input) };

describe("what the model reads back from the tool", () => {
  it.each(["groq", "demo"] as const)("is the note in the same turn, with the %s tools", async (mode) => {
    const model = demoModel({ initialDelayInMs: 0, toolChunkDelayInMs: 0 });
    const result = streamText({ model, tools: chatTools(mode), stopWhen: STOP_WHEN, prompt: "a sunset" });
    await result.consumeStream();
    expect(model.doStreamCalls).toHaveLength(2);
    expect(model.doStreamCalls[1]?.prompt.at(-1)).toMatchObject({ role: "tool", content: [{ output: note }] });
  });

  it("is the note in later turns too, even if the browser sends back a broken scene", async () => {
    const turn = (output: unknown) =>
      [
        {
          id: "1",
          role: "assistant",
          parts: [{ type: "tool-designScene", toolCallId: "a", state: "output-available", input, output }],
        },
      ] as DesignerMessage[];
    for (const output of [buildScene(input), {}]) {
      const messages = await convertToModelMessages(turn(output), { tools: chatTools("groq") });
      expect(messages.at(-1)).toMatchObject({ role: "tool", content: [{ output: note }] });
    }
  });
});
