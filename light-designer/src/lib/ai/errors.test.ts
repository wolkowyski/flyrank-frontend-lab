import { APICallError, RetryError } from "ai";
import { describe, expect, it } from "vitest";
import { CHAT_ERRORS, chatErrorMessage, chatErrorText, CONNECTION_LOST, SCENE_ERRORS, SceneError } from "./errors";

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

  it("passes a designed scene error on as is, and keeps any other error generic", () => {
    expect(chatErrorMessage(new SceneError("crossFadeNeedsTwoColors"))).toBe(SCENE_ERRORS.crossFadeNeedsTwoColors);
    expect(chatErrorMessage(new Error("TypeError at /var/task/route.js:12"))).toMatch(/could not answer/);
  });
});

describe("chatErrorText", () => {
  it("shows a sentence from the route as is, streamed or as an error response's body", () => {
    expect(chatErrorText(new Error(CHAT_ERRORS.rateLimited))).toBe(CHAT_ERRORS.rateLimited);
    expect(chatErrorText(new Error(CHAT_ERRORS.invalidSabotage))).toBe(CHAT_ERRORS.invalidSabotage);
  });

  it("falls back to the connection when the error is anything else", () => {
    for (const message of ["Failed to fetch", "network error", '{"error":"stack at /var/task"}', ""]) {
      expect(chatErrorText(new Error(message))).toBe(CONNECTION_LOST);
    }
  });
});
