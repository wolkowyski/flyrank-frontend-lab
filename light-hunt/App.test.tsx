import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import type { Artwork } from "./model";
import { searchArtworks } from "./museum";

vi.mock("./museum", () => ({ searchArtworks: vi.fn<typeof searchArtworks>() }));
const mockSearch = vi.mocked(searchArtworks);

const art = (id: number): Artwork => ({
  id,
  title: `Work ${id}`,
  artist: `Artist ${id}`,
  date: "1900",
  technique: "oil on canvas",
  image: `https://img/${id}.jpg`,
  width: 800,
  height: 600,
  url: `https://museum/${id}`,
});

beforeEach(() => {
  localStorage.clear();
  mockSearch.mockReset();
  mockSearch.mockResolvedValue([art(1), art(2)]);
});

describe("Light hunt page", () => {
  it("hangs a random wall with a wall label for each work", async () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Light hunt" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Light picks" })).toBeInTheDocument();

    const image = await screen.findByRole("img", { name: "Work 1, Artist 1" });
    expect(image).toHaveAttribute("width", "800");
    expect(image).toHaveAttribute("height", "600");
    expect(image).toHaveAttribute("loading", "lazy");
    expect(screen.getAllByRole("link", { name: /view at the museum/i })[0]).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/museum\//),
    );
    expect(screen.getByText(/Cleveland Museum of Art Open Access, CC0/)).toBeInTheDocument();
  });

  it("searches and names the results", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("img", { name: /Work 1/ });
    mockSearch.mockResolvedValue([art(7)]);

    await user.type(screen.getByRole("searchbox", { name: "Search the collection" }), "monet");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByRole("heading", { name: "Results for “monet”" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Work 7/ })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Work 1/ })).not.toBeInTheDocument();
  });

  it("shows a too-short query next to the field", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("img", { name: /Work 1/ });

    await user.type(screen.getByRole("searchbox", { name: "Search the collection" }), "a");
    await user.click(screen.getByRole("button", { name: "Search" }));

    const field = screen.getByRole("searchbox", { name: "Search the collection" });
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(/at least 2 characters/i);
  });

  it("saves a work, counts it, and lists it under Saved", async () => {
    const user = userEvent.setup();
    render(<App />);
    const save = await screen.findByRole("button", { name: "Save Work 1" });
    expect(save).toHaveAttribute("aria-pressed", "false");

    await user.click(save);
    expect(save).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Saved (1)" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Saved (1)" }));
    expect(screen.getByRole("heading", { name: "Saved" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saved (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("tells the visitor what to do when nothing is saved", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("img", { name: /Work 1/ });
    await user.click(screen.getByRole("button", { name: "Saved (0)" }));
    expect(screen.getByText(/No saved works yet/)).toBeInTheDocument();
  });

  it("shows an alert with a next step when the request fails", async () => {
    mockSearch.mockRejectedValue(new Error("The museum did not answer."));
    render(<App />);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(/The museum did not answer/)).toBeInTheDocument();
    expect(alert).toHaveTextContent(/Hang a new wall/);
  });

  it("explains an empty result", async () => {
    mockSearch.mockResolvedValue([]);
    render(<App />);
    expect(await screen.findByText(/Nothing hangs here/)).toBeInTheDocument();
  });

  it("shows a loading message while the wall is being hung", () => {
    mockSearch.mockReturnValue(new Promise(() => {}));
    render(<App />);
    expect(screen.getByText(/Hanging the wall/)).toBeInTheDocument();
  });

  it("hangs a new wall on request", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("img", { name: /Work 1/ });
    mockSearch.mockResolvedValue([art(9)]);
    await user.click(screen.getByRole("button", { name: "Hang a new wall" }));
    expect(await screen.findByRole("img", { name: /Work 9/ })).toBeInTheDocument();
  });
});
