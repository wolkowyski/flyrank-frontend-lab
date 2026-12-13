import { APICallError, RetryError } from "ai";

const MESSAGES = {
  rateLimited: "The model is getting too many requests right now. Wait a moment and try again.",
  keyRejected: "The server's model key was rejected, so the model cannot answer.",
  providerDown: "The model provider is having trouble. Try again in a moment.",
  unknown: "The model could not answer. Try again.",
} as const;

/** Every sentence the route can send; the chat shows one of these as is, anything else generically. */
export const CHAT_ERROR_MESSAGES: readonly string[] = Object.values(MESSAGES);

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
  const status = statusOf(error);
  if (status === 429) return MESSAGES.rateLimited;
  if (status === 401 || status === 403) return MESSAGES.keyRejected;
  if (status !== undefined && status >= 500) return MESSAGES.providerDown;
  return MESSAGES.unknown;
}
