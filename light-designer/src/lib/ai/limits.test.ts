import { describe, expect, it } from "vitest";
import { clientAddress, createRateLimiter, isChatMessage, MAX_MESSAGE_CHARS, MAX_MESSAGES, overLimit } from "./limits";

const user = (text: string) => ({ role: "user", parts: [{ type: "text", text }] });

describe("createRateLimiter", () => {
  it("lets the allowed requests through, then says how long to wait until the window ends", () => {
    const retryAfter = createRateLimiter({ requests: 2, windowMs: 60_000 });
    expect(retryAfter("a", 0)).toBe(0);
    expect(retryAfter("a", 1_000)).toBe(0);
    expect(retryAfter("a", 30_000)).toBe(30);
    expect(retryAfter("a", 59_500)).toBe(1);
  });

  it("counts each address on its own and starts a new window once the old one ends", () => {
    const retryAfter = createRateLimiter({ requests: 1, windowMs: 60_000 });
    expect(retryAfter("a", 0)).toBe(0);
    expect(retryAfter("b", 0)).toBe(0);
    expect(retryAfter("a", 1)).toBeGreaterThan(0);
    expect(retryAfter("a", 60_000)).toBe(0);
  });
});

describe("clientAddress", () => {
  it("takes the first address the proxy reports", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" } });
    expect(clientAddress(req)).toBe("203.0.113.7");
  });

  it("shares one key when there is no address", () => {
    expect(clientAddress(new Request("http://x"))).toBe("unknown");
  });
});

describe("isChatMessage", () => {
  it("accepts what the chat sends back: both sides, with text and scene calls", () => {
    expect(isChatMessage(user("warm"))).toBe(true);
    const parts = [{ type: "step-start" }, { type: "tool-designScene" }, { type: "text" }];
    expect(isChatMessage({ role: "assistant", parts })).toBe(true);
  });

  it("refuses a system message and a file, whose address the server would download", () => {
    expect(isChatMessage({ role: "system", parts: [{ type: "text" }] })).toBe(false);
    expect(isChatMessage({ role: "user", parts: [{ type: "text" }, { type: "file" }] })).toBe(false);
  });
});

describe("overLimit", () => {
  it("accepts a conversation at the caps", () => {
    const messages = Array.from({ length: MAX_MESSAGES }, () => user("x".repeat(MAX_MESSAGE_CHARS)));
    expect(overLimit(messages)).toBeNull();
  });

  it("refuses one message past the conversation cap", () => {
    expect(overLimit(Array.from({ length: MAX_MESSAGES + 1 }, () => user("hi")))).toBe("conversationTooLong");
  });

  it("refuses a user message one character past the cap", () => {
    expect(overLimit([user("x".repeat(MAX_MESSAGE_CHARS + 1))])).toBe("messageTooLong");
  });

  it("does not cap the assistant's own text, which the body size bounds instead", () => {
    const answer = { role: "assistant", parts: [{ type: "text", text: "x".repeat(MAX_MESSAGE_CHARS + 1) }] };
    expect(overLimit([answer])).toBeNull();
  });
});
