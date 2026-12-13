import { streamText } from "ai";
import { describe, expect, it } from "vitest";
import { demoModel, demoReply, toDeltas } from "./demo";

describe("demoReply", () => {
  it.each([
    ["Warm light to read by", "amber"],
    ["something CALM that breathes", "breathing blue"],
    ["I need to focus on work", "cool white"],
    ["party time", "seven built-in colors"],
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
      model: demoModel({ initialDelayInMs: 0 }),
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
