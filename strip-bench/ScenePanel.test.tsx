import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { STORAGE_KEY } from "./scenes";

beforeEach(() => {
  localStorage.clear();
  // jsdom has no WebGL and says so in the console.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
});

afterEach(() => vi.restoreAllMocks());

const nameField = () => screen.getByRole("textbox", { name: "Scene name" });
const saveButton = () => screen.getByRole("button", { name: "Save scene" });

async function saveAs(name: string) {
  const user = userEvent.setup();
  await user.clear(nameField());
  await user.type(nameField(), name);
  await user.click(saveButton());
}

describe("scenes", () => {
  it("saves the current settings and loads them back", async () => {
    const user = userEvent.setup();
    render(<App />);
    await saveAs("Desk glow");

    // The speed and brightness readouts are status regions too, so find this one by its text.
    expect(screen.getByText("Saved Desk glow")).toHaveAttribute("aria-live", "polite");
    expect(nameField()).toHaveValue("");
    expect(screen.getByRole("list", { name: "Saved scenes" })).toHaveTextContent("Desk glow");

    fireEvent.change(screen.getByLabelText("Color"), { target: { value: "#00ff00" } });
    fireEvent.change(screen.getByRole("slider", { name: /^Brightness/ }), { target: { value: "20" } });
    await user.click(screen.getByRole("radio", { name: "Direct" }));
    expect(screen.getByRole("radio", { name: "Direct" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Load Desk glow" }));
    expect(screen.getByRole("radio", { name: "Breathing" })).toBeChecked();
    expect(screen.getByLabelText("Color")).toHaveValue("#7c3aed");
    expect(screen.getByRole("slider", { name: /^Speed/ })).toHaveValue("45");
    expect(screen.getByRole("slider", { name: /^Brightness/ })).toHaveValue("80");
    expect(screen.getByRole("checkbox", { name: /built-in colors/ })).not.toBeChecked();
  });

  it("shows the error next to the field and puts focus back on it", async () => {
    render(<App />);
    await userEvent.setup().click(saveButton());

    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(nameField()).toHaveAccessibleDescription("Name the scene first");
    expect(nameField()).toHaveFocus();
    expect(screen.queryByRole("list", { name: "Saved scenes" })).not.toBeInTheDocument();
  });

  it.each([
    ["only spaces", "   ", "Name the scene first"],
    ["over 30 characters", "A".repeat(31), "Keep it under 30 characters"],
  ])("rejects a name with %s, saying why next to the field", async (_, name, message) => {
    render(<App />);
    await saveAs(name);

    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(nameField()).toHaveAccessibleDescription(message);
    expect(screen.queryByRole("list", { name: "Saved scenes" })).not.toBeInTheDocument();
  });

  it("clears the error as soon as the name is edited", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(saveButton());
    await user.type(nameField(), "D");

    expect(nameField()).not.toHaveAttribute("aria-invalid");
    expect(nameField()).not.toHaveAccessibleDescription();
    expect(screen.queryByText("Name the scene first")).not.toBeInTheDocument();
  });

  it("rejects a duplicate name in another case", async () => {
    render(<App />);
    await saveAs("Desk glow");
    await saveAs("desk GLOW");

    expect(nameField()).toHaveAccessibleDescription("You already have a scene called Desk glow");
    expect(nameField()).toHaveFocus();
    expect(screen.getAllByRole("button", { name: /^Load/ })).toHaveLength(1);
  });

  it("deletes a scene right away", async () => {
    render(<App />);
    await saveAs("Desk glow");
    await userEvent.setup().click(screen.getByRole("button", { name: "Delete Desk glow" }));

    expect(screen.queryByRole("button", { name: "Load Desk glow" })).not.toBeInTheDocument();
    expect(nameField()).toHaveFocus();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")).toEqual([]);
  });

  it("keeps scenes between visits", async () => {
    const { unmount } = render(<App />);
    await saveAs("Desk glow");
    unmount();

    render(<App />);
    expect(screen.getByRole("button", { name: "Load Desk glow" })).toBeInTheDocument();
  });

  it("keeps the scenes another tab saved while this one was open", async () => {
    render(<App />);
    await saveAs("Desk glow");
    const [mine] = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as { settings: unknown }[];
    localStorage.setItem(STORAGE_KEY, JSON.stringify([mine, { name: "From the other tab", settings: mine?.settings }]));
    fireEvent(window, new StorageEvent("storage", { key: STORAGE_KEY }));
    await saveAs("Night");

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")).toMatchObject([
      { name: "Desk glow" },
      { name: "From the other tab" },
      { name: "Night" },
    ]);
  });

  it("disables saving at 8 scenes and says why", async () => {
    render(<App />);
    for (let i = 1; i <= 8; i++) await saveAs(`Scene ${i}`);

    expect(saveButton()).toBeDisabled();
    expect(saveButton()).toHaveAccessibleDescription("8 of 8 scenes saved. Delete one to save another");
    expect(screen.getByText("8 of 8 scenes saved. Delete one to save another")).toBeVisible();

    await userEvent.setup().click(screen.getByRole("button", { name: "Delete Scene 3" }));
    expect(saveButton()).toBeEnabled();
  });
});
