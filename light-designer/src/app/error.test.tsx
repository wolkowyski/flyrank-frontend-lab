import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ErrorScreen from "./error";

describe("the route error screen", () => {
  it("says the screen failed, offers to retry it and a way back to the designer", async () => {
    const retry = vi.fn<() => void>();
    render(<ErrorScreen error={Object.assign(new Error("boom at /var/task"), { digest: "123abc" })} retry={retry} />);

    expect(screen.getByRole("heading", { level: 1, name: "This screen did not load" })).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
    expect(screen.getByText("123abc")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the designer" })).toHaveAttribute("href", "/");

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("leaves the reference out when the error has no digest", () => {
    render(<ErrorScreen error={new Error("client side")} retry={vi.fn<() => void>()} />);
    expect(screen.queryByText(/Reference/)).not.toBeInTheDocument();
  });
});
