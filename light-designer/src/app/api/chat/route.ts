import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";
import { chatModel, PROVIDER_OPTIONS, STREAM_TRANSFORM, SYSTEM_PROMPT } from "@/lib/ai/config";
import { chatErrorMessage } from "@/lib/ai/errors";
import { readEnv } from "@/lib/env";

// The chat route: takes the whole conversation (useChat sends every turn) and streams the answer
// back as AI SDK UI message chunks over server-sent events.
export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const parsed = await safeValidateUIMessages({
    messages: typeof body === "object" && body !== null ? (body as { messages?: unknown }).messages : undefined,
  });
  // Only the people in the conversation: a "system" message from the browser would replace the
  // system prompt and turn this route into an open proxy for the server's key.
  if (!parsed.success || parsed.data.some((m) => m.role !== "user" && m.role !== "assistant")) {
    return Response.json({ error: "The request did not contain a valid conversation." }, { status: 400 });
  }

  const result = streamText({
    model: chatModel(readEnv().chatMode),
    instructions: SYSTEM_PROMPT,
    messages: await convertToModelMessages(parsed.data),
    providerOptions: PROVIDER_OPTIONS,
    experimental_transform: STREAM_TRANSFORM,
    // Stop pressed in the browser closes the request; this cancels the call to the model too.
    abortSignal: req.signal,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      sendReasoning: false,
      // The browser gets a safe sentence; the server log keeps the real cause.
      onError: (error) => {
        console.error("[api/chat]", error);
        return chatErrorMessage(error);
      },
    }),
    // Keeps reading the model's stream when the client disconnects, so an abort cleans up properly.
    consumeSseStream: consumeStream,
  });
}
