/*
  Production hygiene for /api/chat (FE-11): what one stranger can make the server's Groq key do.
  The caps hold in every mode; the rate limit only guards the real model (demo mode costs nothing,
  and the e2e suite sends many messages from one address). Client-safe: the chat imports the caps.
*/

/** Longest message the box accepts and the route lets through, in characters. */
export const MAX_MESSAGE_CHARS = 500;

/** Messages in one conversation, both sides counted: 20 turns. */
export const MAX_MESSAGES = 40;

/** Largest request body, in characters. Bounds what an edited client can put in earlier turns. */
export const MAX_BODY_CHARS = 64_000;

/** Tokens one model step may write, reasoning included. A full answer uses a few hundred. */
export const MAX_OUTPUT_TOKENS = 1024;

/** Requests to the real model per address and window. */
export const RATE_LIMIT = { requests: 10, windowMs: 60_000 };

type Window = { count: number; resetAt: number };

/**
 * A fixed-window limit per address, kept in the function instance's memory. Vercel reuses an
 * instance across requests, so this stops a script hammering the route from one address; it is
 * not a global quota (a new instance starts empty), and Groq's own free-tier limits stay the
 * hard ceiling. Returns the seconds to wait, or 0 when the request may go ahead.
 */
export function createRateLimiter({ requests, windowMs } = RATE_LIMIT) {
  const windows = new Map<string, Window>();
  return function retryAfter(key: string, now = Date.now()): number {
    // Expired windows are dropped once the map grows, so memory stays bounded.
    if (windows.size > 1000) for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
    const current = windows.get(key);
    if (!current || current.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return 0;
    }
    if (current.count >= requests) return Math.ceil((current.resetAt - now) / 1000);
    current.count += 1;
    return 0;
  };
}

/** The caller's address as Vercel's proxy reports it; one shared key when there is none. */
export function clientAddress(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

const CHAT_PARTS: readonly string[] = ["text", "step-start", "tool-designScene"];

/**
 * Whether a message is one this chat could have produced. A "system" message from the browser would
 * replace the system prompt and turn the route into an open proxy for the server's key. A "file"
 * part would make the server download whatever address it names before calling the model.
 */
export const isChatMessage = (message: { role: string; parts: { type: string }[] }) =>
  (message.role === "user" || message.role === "assistant") && message.parts.every((p) => CHAT_PARTS.includes(p.type));

/** Why a validated conversation is refused, or null when it fits the caps. */
export function overLimit(messages: { role: string; parts: { type: string; text?: string }[] }[]) {
  if (messages.length > MAX_MESSAGES) return "conversationTooLong" as const;
  const tooLong = messages.some(
    (m) => m.role === "user" && m.parts.some((p) => p.type === "text" && (p.text?.length ?? 0) > MAX_MESSAGE_CHARS),
  );
  return tooLong ? ("messageTooLong" as const) : null;
}
