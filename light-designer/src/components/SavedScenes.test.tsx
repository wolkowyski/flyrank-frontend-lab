import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StripSettings } from "../../../strip-bench/bledom";
import { STORAGE_KEY } from "../lib/savedScenes";
import { SavedScenes } from "./SavedScenes";

// The address, as the router would hand it over: null on /scenes, the id on /scenes/<id>.
const route = vi.hoisted(() => ({ segment: null as string | null, replace: vi.fn<(href: string) => void>() }));
vi.mock("next/navigation", () => ({
  useSelectedLayoutSegment: () => route.segment,
  useRouter: () => ({ replace: route.replace }),
}));
vi.mock("next/link", () => import("../test/link"));

const sunset: StripSettings = {
  mode: "crossFade",
  color: [255, 122, 60],
  secondColor: [123, 77, 255],
  randomColors: false,
  speed: 30,
  brightness: 70,
};
const reading: StripSettings = { ...sunset, mode: "direct", color: [255, 179, 71], secondColor: [0, 0, 0], speed: 0 };
const both = [
  { name: "Sunset loop", settings: sunset },
  { name: "Luz de día", settings: reading },
];

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as { name: string }[];
const leds = () => within(screen.getByRole("list", { name: "Your scenes, one per light" })).getAllByRole("link");
const led = (name: string) => screen.getByRole("link", { name });

function open(segment: string | null, scenes = both) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes));
  route.segment = segment;
  return render(<SavedScenes />);
}

beforeEach(() => {
  localStorage.clear();
  route.replace.mockClear();
});

describe("SavedScenes", () => {
  it("lights one LED per scene and opens the first", () => {
    open(null);
    expect(screen.getByText("2 of 8 saved")).toBeInTheDocument();
    expect(leds().map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Sunset loop", "/scenes/sunset-loop"],
      ["Luz de día", "/scenes/luz-de-dia"],
    ]);
    expect(led("Sunset loop")).toHaveAttribute("aria-current", "true");
    expect(led("Luz de día")).not.toHaveAttribute("aria-current");

    const scene = screen.getByRole("region", { name: "Sunset loop" });
    expect(
      within(scene).getByRole("img", { name: "Sunset loop on the strip: Cross fade (2 colors)" }),
    ).toBeInTheDocument();
    expect(within(scene).getByText("Red to blue")).toBeInTheDocument();
    expect(within(scene).getByRole("table", { name: "Protocol frames" })).toHaveTextContent(
      "7E 05 03 93 03 FF FF 00 EF",
    );
  });

  it("opens the scene of the address, encoded or not", () => {
    open(encodeURIComponent("luz-de-dia"));
    expect(screen.getByRole("region", { name: "Luz de día" })).toBeInTheDocument();
    expect(led("Luz de día")).toHaveAttribute("aria-current", "true");
  });

  it("puts a scene on the strip, and says where to see it", async () => {
    open(null);
    expect(screen.queryByText(/On the strip now/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Apply to strip" }));
    expect(screen.getByText(/On the strip now/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the designer" })).toHaveAttribute("href", "/");
  });

  it("deletes a scene right away, leaves its address and offers to undo", async () => {
    open("sunset-loop");
    await userEvent.click(screen.getByRole("button", { name: "Delete Sunset loop" }));

    expect(stored().map((s) => s.name)).toEqual(["Luz de día"]);
    expect(route.replace).toHaveBeenCalledWith("/scenes", { scroll: false });
    // The address still names it until the router moves on; that is not an unknown scene.
    expect(screen.getByRole("region", { name: "Luz de día" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Deleted Sunset loop");
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();
  });

  it("Undo brings it back and returns to it", async () => {
    open("sunset-loop");
    await userEvent.click(screen.getByRole("button", { name: "Delete Sunset loop" }));
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(stored().map((s) => s.name)).toEqual(["Luz de día", "Sunset loop"]);
    expect(route.replace).toHaveBeenLastCalledWith("/scenes/sunset-loop", { scroll: false });
    expect(led("Sunset loop")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Sunset loop is back");
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });

  it("with nothing saved, points to the designer", () => {
    open(null, []);
    expect(screen.getByText("0 of 8 saved")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Describe a light" })).toHaveAttribute("href", "/");
  });

  it("says when this browser has no scene at that address", () => {
    open("desk-glow");
    expect(screen.getByRole("heading", { name: "No scene here" })).toBeInTheDocument();
    expect(screen.getByText(/There is no “desk-glow” in this browser/)).toBeInTheDocument();
    expect(leds()).toHaveLength(2);
  });
});
