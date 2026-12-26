import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { PLAYGROUND_URL } from "./content";

const ownSide = () => within(screen.getByRole("region", { name: "Built by hand" }));

function ownTabs() {
  return within(screen.getByRole("tablist", { name: "FlyRank tracks" }));
}

describe("hand-built tabs", () => {
  it("moves selection and focus with the arrow keys, wrapping at both ends", async () => {
    const user = userEvent.setup();
    render(<App />);
    const tabs = ownTabs();

    await user.click(tabs.getByRole("tab", { name: "AI Fluency" }));
    await user.keyboard("{ArrowRight}");
    expect(tabs.getByRole("tab", { name: "Backend" })).toHaveFocus();
    expect(tabs.getByRole("tab", { name: "Backend" })).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(tabs.getByRole("tab", { name: "AI Fluency" })).toHaveFocus();

    await user.keyboard("{ArrowLeft}");
    expect(tabs.getByRole("tab", { name: "Frontend" })).toHaveFocus();
    expect(ownSide().getByRole("tabpanel", { name: "Frontend" })).toBeVisible();
  });

  it("jumps with Home and End and keeps only the selected tab in the Tab order", async () => {
    const user = userEvent.setup();
    render(<App />);
    const tabs = ownTabs();

    await user.click(tabs.getByRole("tab", { name: "Backend" }));
    await user.keyboard("{End}");
    expect(tabs.getByRole("tab", { name: "Frontend" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(tabs.getByRole("tab", { name: "AI Fluency" })).toHaveFocus();

    const order = tabs.getAllByRole("tab").map((tab) => tab.tabIndex);
    expect(order).toEqual([0, -1, -1]);

    // Tab leaves the tab list and lands on the panel, not on the next tab.
    await user.tab();
    expect(ownSide().getByRole("tabpanel", { name: "AI Fluency" })).toHaveFocus();
  });
});

describe("hand-built tabs and the browser's own keys", () => {
  it("leaves Alt+Left to the browser, which goes back with it", async () => {
    render(<App />);
    const tab = ownTabs().getByRole("tab", { name: "AI Fluency" });
    tab.focus();
    expect(fireEvent.keyDown(tab, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(tab).toHaveAttribute("aria-selected", "true");
  });
});

describe("disclosure", () => {
  it("shows and hides its content from the keyboard", async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole("button", { name: "What counts toward a certificate" });
    const text = /five assignments from the track/i;

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(text)).not.toBeVisible();

    button.focus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(text)).toBeVisible();

    await user.keyboard(" ");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

describe("hand-built dialog", () => {
  const opener = () => ownSide().getByRole("button", { name: "Copy the link to this piece" });

  it("moves focus in, makes the page inert, and keeps Tab inside", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(opener());

    const dialog = screen.getByRole("dialog", { name: "Copy the submission link" });
    const link = within(dialog).getByRole("textbox", { name: "Link" });
    expect(link).toHaveFocus();
    expect(container.firstElementChild).toHaveAttribute("inert");

    await user.tab({ shift: true });
    expect(within(dialog).getByRole("button", { name: "Copy link" })).toHaveFocus();
    await user.tab();
    expect(link).toHaveFocus();
  });

  it("closes on Escape and returns focus to the button that opened it", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(opener());
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener()).toHaveFocus();
    expect(container.firstElementChild).not.toHaveAttribute("inert");
  });

  it("copies the link with the note and says so", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(opener());
    await user.type(screen.getByRole("textbox", { name: /note/i }), "Keyboard only, please.");
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await navigator.clipboard.readText()).toBe(`${PLAYGROUND_URL}\n\nKeyboard only, please.`);
    expect(screen.getAllByText("Copied the link to your clipboard.")).toHaveLength(1);
    expect(opener()).toHaveFocus();
  });
});

describe("the copy form", () => {
  it("keeps the dialog, the note and the link at hand when the clipboard is refused", async () => {
    const user = userEvent.setup();
    render(<App />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    await user.click(ownSide().getByRole("button", { name: "Copy the link to this piece" }));
    await user.type(screen.getByRole("textbox", { name: /note/i }), "Keyboard only, please.");
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not copy/i);
    expect(screen.getByRole("textbox", { name: /note/i })).toHaveValue("Keyboard only, please.");
    const link = screen.getByRole<HTMLInputElement>("textbox", { name: "Link" });
    expect(link).toHaveFocus();
    expect(link.selectionEnd).toBe(PLAYGROUND_URL.length);
  });
});

describe("shadcn/ui dialog, for comparison", () => {
  it("closes on Escape and returns focus too", async () => {
    const user = userEvent.setup();
    render(<App />);
    const trigger = within(screen.getByRole("region", { name: "shadcn/ui, for comparison" })).getByRole("button", {
      name: "Copy the link to this piece",
    });
    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Copy the submission link" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
