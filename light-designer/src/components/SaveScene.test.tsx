import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { STORAGE_KEY } from "../lib/savedScenes";
import { toScene } from "../lib/scene";
import { SaveScene } from "./SaveScene";

vi.mock("next/link", () => import("../test/link"));

const sunset: StripSettings = {
  mode: "crossFade",
  color: [255, 122, 60],
  secondColor: [123, 77, 255],
  randomColors: false,
  speed: 30,
  brightness: 70,
};
const calm: StripSettings = { ...sunset, mode: "breathing", color: [0, 0, 255] };

const store = (...scenes: { name: string; settings: StripSettings }[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes));
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as { name: string }[];

const saveButton = () => screen.getByRole("button", { name: "Save scene" });
const nameField = () => screen.getByRole("textbox", { name: "Scene name" });
const link = () => screen.getByRole("link", { name: "See your scenes" });

beforeEach(() => localStorage.clear());

describe("SaveScene", () => {
  it("saves in one press, says so and leads to the scene, with the focus on the way there", async () => {
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    await userEvent.click(saveButton());

    expect(stored()).toEqual([{ name: "Sunset loop", settings: sunset }]);
    expect(link()).toHaveAttribute("href", "/scenes/sunset-loop");
    expect(link()).toHaveFocus();
    expect(link()).toHaveAccessibleDescription("Saved.");
    expect(screen.queryByRole("button", { name: "Save scene" })).not.toBeInTheDocument();
  });

  it("knows a scene that was already saved", () => {
    store({ name: "Sunset loop", settings: sunset });
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    expect(screen.getByText("Saved.")).toBeInTheDocument();
  });

  it("asks for another name only when a different scene has it", async () => {
    store({ name: "Sunset loop", settings: calm });
    const user = userEvent.setup();
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    await user.click(saveButton());

    expect(nameField()).toHaveFocus();
    expect(nameField()).toHaveValue("Sunset loop");
    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(nameField()).toHaveAccessibleDescription("You already have a scene called Sunset loop");

    await user.clear(nameField());
    await user.type(nameField(), "Sunset, slower{Enter}");
    expect(stored().map((s) => s.name)).toEqual(["Sunset loop", "Sunset, slower"]);
    expect(link()).toHaveAttribute("href", "/scenes/sunset-slower");
    expect(link()).toHaveAccessibleDescription("Saved as Sunset, slower.");
  });

  it("asks for a shorter name when the designer's is too long to save", async () => {
    render(<SaveScene scene={toScene("A very long evening by the open window", sunset)} />);
    await userEvent.click(saveButton());
    expect(nameField()).toHaveAccessibleDescription("Keep it under 30 characters");
    expect(stored()).toEqual([]);
  });

  it("Cancel gives the button back, with the focus on it", async () => {
    store({ name: "Sunset loop", settings: calm });
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    await userEvent.click(saveButton());
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(saveButton()).toHaveFocus();
    expect(stored()).toHaveLength(1);
  });

  it("with 8 scenes saved, says why it cannot save and where to make room", async () => {
    store(...Array.from({ length: 8 }, (_, i) => ({ name: `Scene ${i + 1}`, settings: calm })));
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    await userEvent.click(saveButton());
    expect(screen.getByRole("alert")).toHaveTextContent("8 of 8 scenes saved. Delete one to save another");
    expect(link()).toHaveAttribute("href", "/scenes");
    expect(saveButton()).toHaveFocus();
    expect(stored()).toHaveLength(8);
  });

  // Last: a list the browser refused to store stays in memory for the rest of the visit.
  it("says when the browser is not keeping it", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    render(<SaveScene scene={toScene("Sunset loop", sunset)} />);
    await userEvent.click(saveButton());
    expect(link()).toHaveAccessibleDescription("Saved for this visit: this browser isn’t keeping data.");
    vi.restoreAllMocks();
  });
});
