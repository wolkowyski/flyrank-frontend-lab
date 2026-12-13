import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";
import { chatModel, chatTools, PROVIDER_OPTIONS, STOP_WHEN, STREAM_TRANSFORM, SYSTEM_PROMPT } from "@/lib/ai/config";
import { CHAT_ERRORS, chatErrorMessage } from "@/lib/ai/errors";
import { cutMidstream, isSabotage, sabotageModel } from "@/lib/ai/sabotage";
import { readEnv } from "@/lib/env";

// The chat route: takes the whole conversation (useChat sends every turn) and streams the answer
// back as AI SDK UI message chunks over server-sent events.
export async function POST(req: Request) {
  const mode = readEnv().chatMode;
  const tools = chatTools(mode);
  const body: unknown = await req.json().catch(() => null);
  const { messages, sabotage } = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  // FE-08 sabotage (src/lib/ai/sabotage.ts). A value is one of the known failures or a mistake, never ignored.
  if (sabotage !== undefined && !isSabotage(sabotage)) return errorResponse(CHAT_ERRORS.invalidSabotage, 400);
  if (sabotage === "429") return errorResponse(CHAT_ERRORS.rateLimited, 429, { "Retry-After": "10" });
  const parsed = await safeValidateUIMessages({
    messages,
    // Earlier tool calls come back from the browser too: their input and output are checked as well.
    tools,
  });
  // Only the people in the conversation: a "system" message from the browser would replace the
  // system prompt and turn this route into an open proxy for the server's key.
  if (!parsed.success || parsed.data.some((m) => m.role !== "user" && m.role !== "assistant")) {
    return errorResponse(CHAT_ERRORS.invalidRequest, 400);
  }

  const result = streamText({
    model: sabotage ? sabotageModel(sabotage) : chatModel(mode),
    tools,
    stopWhen: STOP_WHEN,
    instructions: SYSTEM_PROMPT,
    messages: await convertToModelMessages(parsed.data),
    providerOptions: PROVIDER_OPTIONS,
    experimental_transform: STREAM_TRANSFORM,
    // Stop pressed in the browser closes the request; this cancels the call to the model too.
    abortSignal: req.signal,
  });

  const stream = toUIMessageStream({
    stream: result.stream,
    sendReasoning: false,
    // The browser gets a safe sentence (for a failed tool call too); the server log keeps the real cause.
    onError: (error) => {
      console.error("[api/chat]", error);
      return chatErrorMessage(error);
    },
  });
  return createUIMessageStreamResponse({
    stream: sabotage === "midstream" ? stream.pipeThrough(cutMidstream()) : stream,
    // Keeps reading the model's stream when the client disconnects, so an abort cleans up properly.
    consumeSseStream: consumeStream,
  });
}

/**
 * A refusal before any streaming. Plain text on purpose: the chat transport hands a failed
 * response's body to useChat as the error message, so the chat can show the sentence as is.
 */
function errorResponse(message: string, status: number, headers?: HeadersInit) {
  return new Response(message, { status, headers });
}
