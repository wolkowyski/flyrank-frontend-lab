import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { applyScene } from "../lib/appliedScene";
import { toScene } from "../lib/scene";
import { Designer } from "./Designer";

vi.mock("next/link", () => import("../test/link"));

describe("the strip of the designer", () => {
  it("is off at first, and shows a scene applied from any screen", () => {
    render(<Designer modelNotice={null} />);
    expect(screen.getByText(/^The strip is off\./)).toBeInTheDocument();

    act(() =>
      applyScene(
        toScene("Night", {
          mode: "breathing",
          color: [0, 0, 255],
          secondColor: [0, 0, 0],
          randomColors: false,
          speed: 10,
          brightness: 20,
        }),
      ),
    );
    expect(screen.getByText("On the strip: Night, Breathing.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "LED strip preview, Night: Breathing" })).toBeInTheDocument();
  });
});
