import { DefaultChatTransport, type UIMessage, type UIMessageChunk } from "ai";

/**
 * Errors the stream if it closes before its `finish` (or `error`) chunk. Chrome reports a cut body
 * as a network error, but WebKit can end it as a clean close, which useChat would take for a
 * complete answer. A close after Stop is not a cut, so an aborted request passes as is.
 */
export function requireFinish(abortSignal?: AbortSignal) {
  let ended = false;
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    transform(chunk, controller) {
      if (chunk.type === "finish" || chunk.type === "error") ended = true;
      controller.enqueue(chunk);
    },
    flush() {
      if (!ended && !abortSignal?.aborted) throw new Error("The answer stream closed before it finished.");
    },
  });
}

/** The default transport, with every answer stream checked by requireFinish. */
export class CheckedChatTransport<Message extends UIMessage> extends DefaultChatTransport<Message> {
  override async sendMessages(options: Parameters<DefaultChatTransport<Message>["sendMessages"]>[0]) {
    const stream = await super.sendMessages(options);
    return stream.pipeThrough(requireFinish(options.abortSignal));
  }
}
