import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { Modal } from "./Modal";

/* A dialog whose only button removes itself, so focus falls to <body> while it is open. */
function Harness() {
  const page = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <>
      <div ref={page}>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Title" description="Description" background={page}>
        {done ? (
          <p>Done</p>
        ) : (
          <button type="button" onClick={() => setDone(true)}>
            Finish
          </button>
        )}
      </Modal>
    </>
  );
}

describe("Modal", () => {
  it("still answers Escape after the focused control disappears", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Finish" }));
    expect(document.body).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  it("brings Tab back into the dialog when focus has fallen out of it", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Finish" }));

    await user.tab();
    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  it("ignores Escape while an input method is composing text", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape", isComposing: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
