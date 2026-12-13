import { APICallError, RetryError } from "ai";

const MESSAGES = {
  rateLimited: "The model is getting too many requests right now. Wait a moment and try again.",
  keyRejected: "The server's model key was rejected, so the model cannot answer.",
  providerDown: "The model provider is having trouble. Try again in a moment.",
  unknown: "The model could not answer. Try again.",
} as const;

/** Every sentence the route can send; the chat shows one of these as is, anything else generically. */
export const CHAT_ERROR_MESSAGES: readonly string[] = Object.values(MESSAGES);

/** Failures of the scene tool that the person can act on. Anything else the tool throws is generic. */
export const SCENE_ERRORS = {
  crossFadeNeedsTwoColors:
    "A cross fade needs two colors and this scene had only one. Ask for a fade between two colors.",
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
  const status = statusOf(error);
  if (status === 429) return MESSAGES.rateLimited;
  if (status === 401 || status === 403) return MESSAGES.keyRejected;
  if (status !== undefined && status >= 500) return MESSAGES.providerDown;
  return MESSAGES.unknown;
}
