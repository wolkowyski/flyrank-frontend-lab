import { APICallError, InvalidToolInputError, RetryError } from "ai";
import { MAX_MESSAGE_CHARS } from "./limits";

/** What the route says when it cannot answer, streamed or as the body of an error response. */
export const CHAT_ERRORS = {
  rateLimited: "The model is getting too many requests right now. Wait a moment and try again.",
  keyRejected: "The server's model key was rejected, so the model cannot answer.",
  providerDown: "The model provider is having trouble. Try again in a moment.",
  invalidRequest: "The request did not contain a valid conversation.",
  invalidSabotage: "That sabotage is not one of midstream, 429 or badjson.",
  tooManyRequests: "You are sending messages faster than this demo allows. Wait a minute and try again.",
  messageTooLong: `That message is too long. Keep it under ${MAX_MESSAGE_CHARS} characters.`,
  conversationTooLong: "This conversation is too long. Reload the page to start a new one.",
  unknown: "The model could not answer. Try again.",
} as const;

// Every sentence the route can send; the chat shows one of these as is, anything else generically.
const CHAT_ERROR_MESSAGES: readonly string[] = Object.values(CHAT_ERRORS);

/** The chat's sentence for a failure the route did not explain: the request or its stream broke. */
export const CONNECTION_LOST =
  "The connection dropped before the answer could finish. Check your connection and try again.";

/** Failures of the scene tool that the person can act on. Anything else the tool throws is generic. */
export const SCENE_ERRORS = {
  crossFadeNeedsTwoColors:
    "A cross fade needs two colors and this scene had only one. Ask for a fade between two colors.",
  unreadableInput: "The designer sent a scene the app could not read, so nothing was built. Ask again.",
} as const;

/** Every sentence a failed tool call can show as is; the chat shows anything else generically. */
export const SCENE_ERROR_MESSAGES: readonly string[] = Object.values(SCENE_ERRORS);

/** Thrown by the scene tool with a message written for the person, so the route can pass it on. */
export class SceneError extends Error {
  constructor(reason: keyof typeof SCENE_ERRORS) {
    super(SCENE_ERRORS[reason]);
    this.name = "SceneError";
  }
}

/** HTTP status of a failed provider call, looking through the SDK's retry wrapper. */
function statusOf(error: unknown): number | undefined {
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  return APICallError.isInstance(cause) ? cause.statusCode : undefined;
}

/**
 * What the chat shows when the model fails. Never the provider's raw message: it can carry
 * request details. The full error is logged on the server instead.
 */
export function chatErrorMessage(error: unknown): string {
  if (error instanceof SceneError) return error.message;
  if (InvalidToolInputError.isInstance(error)) return SCENE_ERRORS.unreadableInput;
  const status = statusOf(error);
  if (status === 429) return CHAT_ERRORS.rateLimited;
  if (status === 401 || status === 403) return CHAT_ERRORS.keyRejected;
  if (status !== undefined && status >= 500) return CHAT_ERRORS.providerDown;
  return CHAT_ERRORS.unknown;
}

/** What the chat shows for useChat's error: one of the route's sentences, or the connection. */
export function chatErrorText(error: Error): string {
  return CHAT_ERROR_MESSAGES.includes(error.message) ? error.message : CONNECTION_LOST;
}
