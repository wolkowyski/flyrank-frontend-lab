import { APICallError, RetryError } from "ai";
import { describe, expect, it } from "vitest";
import { chatErrorMessage } from "./errors";

const apiError = (statusCode: number) =>
  new APICallError({
    message: "provider said something with details",
    url: "https://api.groq.com/openai/v1/chat/completions",
    requestBodyValues: {},
    statusCode,
  });

describe("chatErrorMessage", () => {
  it.each([
    [429, /too many requests/],
    [401, /key was rejected/],
    [503, /having trouble/],
    [400, /could not answer/],
  ])("maps HTTP %i to a safe sentence", (status, expected) => {
    expect(chatErrorMessage(apiError(status))).toMatch(expected);
  });

  it("looks through the SDK's retry wrapper to the last attempt", () => {
    const retry = new RetryError({
      message: "failed after 3 attempts",
      reason: "maxRetriesExceeded",
      errors: [apiError(429)],
    });
    expect(chatErrorMessage(retry)).toMatch(/too many requests/);
  });

  it("never repeats the provider's own message", () => {
    expect(chatErrorMessage(apiError(500))).not.toContain("details");
    expect(chatErrorMessage(new TypeError("fetch failed"))).toBe("The model could not answer. Try again.");
  });
});
