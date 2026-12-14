import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UIMessageChunk } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAT_ERRORS, CONNECTION_LOST } from "../../lib/ai/errors";
import { buildScene, type Scene, type SceneInput } from "../../lib/ai/tools";
import { Chat } from "./Chat";

// The chat runs for real (useChat, the checked transport, the renderer); only the network is fake.
// Each request to /api/chat gets an answer stream the test writes chunk by chunk, so every state
// between Send and the finished answer can be checked. The real route and the model are never called.

type Answer = { push: (...chunks: UIMessageChunk[]) => void; close: () => void };

let answers: Answer[];
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

function streamedAnswer(signal: AbortSignal | null | undefined): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      answers.push({
        push: (...chunks) => {
          for (const chunk of chunks) controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
        },
        close: () => controller.close(),
      });
      // What a real fetch does when Stop aborts the request.
      signal?.addEventListener("abort", () => controller.error(new DOMException("Aborted", "AbortError")));
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
  });
}

/** The body of the nth request to the chat route. */
const requestBody = (n: number) => JSON.parse(String(fetchMock.mock.calls[n]?.[1]?.body)) as Record<string, unknown>;

const words = (...deltas: string[]): UIMessageChunk[] => [
  { type: "start" },
  { type: "text-start", id: "t" },
  ...deltas.map((delta): UIMessageChunk => ({ type: "text-delta", id: "t", delta })),
];
const finished: UIMessageChunk[] = [{ type: "text-end", id: "t" }, { type: "finish" }];

beforeEach(() => {
  answers = [];
  fetchMock = vi.fn<typeof fetch>(async (_url, init) => streamedAnswer(init?.signal));
  vi.stubGlobal("fetch", fetchMock);
  // The scene card animates with requestAnimationFrame and jumpToLatest scrolls; jsdom has neither.
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  Element.prototype.scrollTo = () => {};
});
afterEach(() => vi.unstubAllGlobals());

const onApplyScene = vi.fn<(toolCallId: string, scene: Scene) => void>();

function renderChat() {
  render(<Chat modelNotice={null} appliedSceneId={null} onApplyScene={onApplyScene} />);
  return userEvent.setup();
}

const log = () => screen.getByRole("log", { name: "Conversation with the light designer" });
const messageBox = () => screen.getByRole("textbox", { name: "Message" });
const turns = () => within(log()).getAllByRole("listitem");

async function send(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(messageBox(), text);
  await user.click(screen.getByRole("button", { name: "Send" }));
}

describe("the message form", () => {
  it("cannot send an empty or blank message", async () => {
    const user = renderChat();
    const sendButton = screen.getByRole("button", { name: "Send" });
    expect(sendButton).toHaveAttribute("aria-disabled", "true");

    await user.type(messageBox(), "   ");
    expect(sendButton).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    await user.click(sendButton);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("starts with ideas that fill the message box, and sends the message trimmed", async () => {
    const user = renderChat();
    await user.click(screen.getByRole("button", { name: "Warm light to read by" }));
    expect(messageBox()).toHaveValue("Warm light to read by");
    expect(messageBox()).toHaveFocus();

    await user.type(messageBox(), "  {Enter}");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestBody(0)).toMatchObject({
      trigger: "submit-message",
      messages: [{ role: "user", parts: [{ type: "text", text: "Warm light to read by" }] }],
    });
  });
});

describe("the chat", () => {
  it("pending: shows the message, says it is thinking and turns Send into Stop", async () => {
    const user = renderChat();
    await send(user, "warm light to read by");

    expect(await screen.findByText("Thinking")).toBeInTheDocument();
    expect(turns()[0]).toHaveTextContent("You said:warm light to read by");
    expect(log()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Stop" })).toHaveAttribute("aria-disabled", "false");
    expect(messageBox()).toHaveValue("");
  });

  it("streaming: the answer grows word by word, and ends with Send back", async () => {
    const user = renderChat();
    await send(user, "warm light to read by");
    await waitFor(() => expect(answers).toHaveLength(1));

    answers[0]!.push(...words("For reading, "));
    expect(await screen.findByText("For reading,")).toBeInTheDocument();
    expect(turns()[1]).toHaveTextContent("Light designer said:");
    expect(log()).toHaveAttribute("aria-busy", "true");
    // Screen readers hear that it is answering, not every word as it lands.
    expect(screen.getByRole("status")).toHaveTextContent("The designer is answering.");

    answers[0]!.push({ type: "text-delta", id: "t", delta: "a warm white." }, ...finished);
    answers[0]!.close();
    expect(await screen.findByText("For reading, a warm white.")).toBeInTheDocument();
    await waitFor(() => expect(log()).toHaveAttribute("aria-busy", "false"));
    expect(screen.getByRole("status")).toHaveTextContent("Light designer said: For reading, a warm white.");
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("Stop ends the request and keeps the words that arrived", async () => {
    const user = renderChat();
    await send(user, "warm light to read by");
    await waitFor(() => expect(answers).toHaveLength(1));
    answers[0]!.push(...words("For reading, "));
    await screen.findByText("For reading,");

    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(await screen.findByRole("button", { name: "Send" })).toBeInTheDocument();
    expect(screen.getByText("For reading,")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Light designer said: For reading,");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("draws a scene the tool builds as a card in the answer, next to the text", async () => {
    const input: SceneInput = { name: "Reading lamp", mode: "breathing", color: "#ffb347", speed: 20, brightness: 70 };
    const scene = buildScene(input);
    const user = renderChat();
    await send(user, "warm light to read by");
    await waitFor(() => expect(answers).toHaveLength(1));

    answers[0]!.push(
      { type: "start" },
      { type: "start-step" },
      { type: "tool-input-start", toolCallId: "call-1", toolName: "designScene" },
    );
    expect(await screen.findByText("Choosing a name")).toBeInTheDocument();

    answers[0]!.push(
      { type: "tool-input-available", toolCallId: "call-1", toolName: "designScene", input },
      { type: "tool-output-available", toolCallId: "call-1", output: scene },
      { type: "finish-step" },
      { type: "start-step" },
      { type: "text-start", id: "t" },
      { type: "text-delta", id: "t", delta: "A warm white for the page." },
      ...finished,
    );
    answers[0]!.close();

    expect(await screen.findByText("Scene ready")).toBeInTheDocument();
    expect(turns()[1]).toHaveTextContent("A warm white for the page.");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Light designer said: Scene ready: Reading lamp. A warm white for the page.",
      ),
    );
    await user.click(within(turns()[1]!).getByRole("button", { name: "Apply to strip" }));
    expect(onApplyScene).toHaveBeenCalledWith("call-1", scene);
  });
});

describe("the chat on errors", () => {
  it("a refused request shows the route's sentence, and Retry sends the same message once", async () => {
    fetchMock.mockResolvedValueOnce(new Response(CHAT_ERRORS.rateLimited, { status: 429 }));
    const user = renderChat();
    await send(user, "warm light to read by");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(CHAT_ERRORS.rateLimited);
    expect(alert).toHaveTextContent("Retry sends your last message again: “warm light to read by”");
    expect(log()).toHaveAttribute("aria-busy", "false");

    await user.dblClick(within(alert).getByRole("button", { name: "Retry message" }));
    await waitFor(() => expect(answers).toHaveLength(1));
    answers[0]!.push(...words("For reading, a warm white."), ...finished);
    answers[0]!.close();

    expect(await screen.findByText("For reading, a warm white.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestBody(1)).toMatchObject({ trigger: "regenerate-message" });
    expect(within(log()).getAllByText("You said:")).toHaveLength(1);
  });

  it("no network: says the connection dropped, not the browser's error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const user = renderChat();
    await send(user, "warm light to read by");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(CONNECTION_LOST);
    expect(alert).not.toHaveTextContent("Failed to fetch");
  });

  it("an answer cut before its end keeps the partial words until Retry replaces them", async () => {
    const user = renderChat();
    await send(user, "warm light to read by");
    await waitFor(() => expect(answers).toHaveLength(1));
    answers[0]!.push(...words("For reading, "));
    answers[0]!.close();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(CONNECTION_LOST);
    expect(screen.getByText("For reading,")).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Retry message" }));
    await waitFor(() => expect(answers).toHaveLength(2));
    answers[1]!.push(...words("Try a warm white."), ...finished);
    answers[1]!.close();

    expect(await screen.findByText("Try a warm white.")).toBeInTheDocument();
    expect(screen.queryByText("For reading,")).not.toBeInTheDocument();
    expect(turns()).toHaveLength(2);
  });
});
