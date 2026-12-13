import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import type { DesignerMessage } from "../../lib/ai/tools";
import { Bubble, messageText } from "./Message";

const renderTurn = (bubble: ReactElement) => render(<ol>{bubble}</ol>);

describe("Bubble", () => {
  it("tells screen readers who said each turn", () => {
    renderTurn(<Bubble author="user" text="warm light to read by" />);
    expect(screen.getByRole("listitem")).toHaveTextContent("You said:warm light to read by");
    expect(screen.queryByText("Light designer said:")).not.toBeInTheDocument();
  });

  it("draws the assistant's tool calls above its text", () => {
    renderTurn(<Bubble author="assistant" text="A warm white for the page." tools={<p>Scene card</p>} />);
    expect(screen.getByRole("listitem")).toHaveTextContent(
      /^Light designer said:Scene card.*A warm white for the page\.$/,
    );
  });

  it("shows only the thinking indicator before the first word", () => {
    renderTurn(<Bubble author="assistant" text="" thinking />);
    expect(screen.getByText("Thinking")).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent(/^Light designer said:Thinking$/);
  });
});

describe("messageText", () => {
  it("joins the text parts in order and leaves the tool calls to their own card", () => {
    const message: DesignerMessage = {
      id: "m-1",
      role: "assistant",
      parts: [
        { type: "step-start" },
        { type: "text", text: "Here is a scene. " },
        {
          type: "tool-designScene",
          toolCallId: "call-1",
          state: "input-streaming",
          input: { name: "Reading lamp" },
        },
        { type: "text", text: "Apply it when you like." },
      ],
    };
    expect(messageText(message)).toBe("Here is a scene. Apply it when you like.");
  });
});
