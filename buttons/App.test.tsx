import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { fakeRequest, RequestFailed } from "./fakeRequest";

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

async function finishRequests() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3000);
  });
}

describe("buttons demo", () => {
  it("sends the message and shows it, then returns to Send", async () => {
    render(<App />);
    await user().click(screen.getByRole("radio", { name: /always succeed/i }));
    await user().click(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByRole("button", { name: "Sending" })).toHaveAttribute("aria-disabled", "true");
    await finishRequests();

    expect(screen.getByRole("list", { name: "Sent messages" })).toHaveTextContent("Can you summarize the last deploy?");
    expect(screen.getAllByRole("status").some((s) => s.textContent === "Message sent.")).toBe(true);
  });

  it("keeps what is typed while the message is on its way", async () => {
    render(<App />);
    await user().click(screen.getByRole("radio", { name: /always succeed/i }));
    await user().click(screen.getByRole("button", { name: "Send" }));
    await user().clear(screen.getByRole("textbox", { name: "Message" }));
    await user().type(screen.getByRole("textbox", { name: "Message" }), "And the next one");
    await finishRequests();

    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue("And the next one");
  });

  it("leaves Enter to an input method that is composing text", async () => {
    render(<App />);
    const box = screen.getByRole("textbox", { name: "Message" });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Sending" })).toBeInTheDocument();
  });

  it("drops clicks while busy and starts only one request", async () => {
    render(<App />);
    await user().click(screen.getByRole("radio", { name: /always succeed/i }));
    const button = screen.getByRole("button", { name: "Send" });
    await user().click(button);
    await user().click(button);
    await user().click(button);

    expect(screen.getAllByText(/clicks dropped while busy/i)[0]).toHaveTextContent("2");
    await finishRequests();
    expect(screen.getByRole("list", { name: "Sent messages" }).querySelectorAll("li")).toHaveLength(1);
  });

  it("shows Retry after a failure and explains it to screen readers", async () => {
    render(<App />);
    await user().click(screen.getByRole("radio", { name: /always fail/i }));
    await user().click(screen.getByRole("button", { name: "Deploy" }));
    await finishRequests();

    expect(screen.getByRole("button", { name: "Retry deploy" })).toHaveAttribute("aria-disabled", "false");
    expect(screen.getAllByRole("status").some((s) => /deploy failed.*retry deploy/i.test(s.textContent ?? ""))).toBe(
      true,
    );
  });

  it("keeps Send disabled with a reason while the message is empty", async () => {
    render(<App />);
    await user().clear(screen.getByRole("textbox", { name: "Message" }));
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).toHaveAccessibleDescription("Write a message first.");
    await user().click(send);
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it("logs each phase change for the state table", async () => {
    render(<App />);
    expect(screen.getByText(/press a button and its states/i)).toBeInTheDocument();
    await user().click(screen.getByRole("radio", { name: /always succeed/i }));
    await user().click(screen.getByRole("button", { name: "Deploy" }));
    await finishRequests();
    const cells = screen.getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toContain("loading");
    expect(cells).toContain("success");
  });
});

describe("fakeRequest", () => {
  it("fails when the random draw is under the failure rate", async () => {
    const promise = fakeRequest({ outcome: "random", random: () => 0.1, minDelayMs: 0, maxDelayMs: 0 });
    vi.advanceTimersByTime(1);
    await expect(promise).rejects.toBeInstanceOf(RequestFailed);
  });

  it("succeeds when the draw is above it", async () => {
    const promise = fakeRequest({ outcome: "random", random: () => 0.5, minDelayMs: 0, maxDelayMs: 0 });
    vi.advanceTimersByTime(1);
    await expect(promise).resolves.toBeUndefined();
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    const promise = fakeRequest({ outcome: "succeed", signal: controller.signal });
    controller.abort(new Error("left the page"));
    await expect(promise).rejects.toThrow("left the page");
  });
});
