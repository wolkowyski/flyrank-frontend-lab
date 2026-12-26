import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchArtworks } from "./museum";
import { SAVED_KEY, useLightHunt } from "./useLightHunt";
import { art } from "./testData";

vi.mock("./museum", () => ({ searchArtworks: vi.fn<typeof searchArtworks>() }));
const mockSearch = vi.mocked(searchArtworks);

beforeEach(() => {
  localStorage.clear();
  mockSearch.mockReset();
  mockSearch.mockResolvedValue([art(1), art(2)]);
});
afterEach(() => vi.restoreAllMocks());

async function ready() {
  const hook = renderHook(() => useLightHunt());
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

describe("useLightHunt", () => {
  it("hangs a random wall when the page opens", async () => {
    const { result } = await ready();
    expect(result.current.artworks.map((a) => a.id).sort()).toEqual([1, 2]);
    expect(result.current.shown).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("tells a search for the word picks apart from the random wall", async () => {
    const { result } = await ready();
    act(() => result.current.setQuery("picks"));
    await act(() => result.current.search());
    expect(result.current.shown).toBe("picks");
    await act(() => result.current.hangWall());
    expect(result.current.shown).toBeNull();
  });

  it("stores a readable error and keeps the wall when a search fails", async () => {
    const { result } = await ready();
    mockSearch.mockRejectedValue(new Error("Could not reach the museum."));
    act(() => result.current.setQuery("moon"));
    await act(() => result.current.search());
    expect(result.current.error).toBe("Could not reach the museum.");
    expect(result.current.fieldError).toBeNull();
    expect(result.current.artworks).toHaveLength(2);
    expect(result.current.loading).toBe(false);
  });

  it("shows an error when the first wall fails", async () => {
    mockSearch.mockRejectedValue(new Error("boom"));
    const { result } = await ready();
    expect(result.current.error).toBe("boom");
    expect(result.current.artworks).toEqual([]);
  });

  it("rejects a short query without calling the museum", async () => {
    const { result } = await ready();
    mockSearch.mockClear();
    act(() => result.current.setQuery(" a "));
    await act(() => result.current.search());
    expect(result.current.fieldError).toMatch(/at least/i);
    expect(result.current.error).toBeNull();
    expect(mockSearch).not.toHaveBeenCalled();

    // A valid search clears the field's message.
    act(() => result.current.setQuery("moon"));
    await act(() => result.current.search());
    expect(result.current.fieldError).toBeNull();
  });

  it("searches with the trimmed query and goes back to the wall view", async () => {
    const { result } = await ready();
    mockSearch.mockClear();
    mockSearch.mockResolvedValue([art(9)]);
    act(() => result.current.setView("saved"));
    act(() => result.current.setQuery("  moonlight "));
    await act(() => result.current.search());
    expect(mockSearch).toHaveBeenCalledWith("moonlight");
    expect(result.current.shown).toBe("moonlight");
    expect(result.current.artworks).toEqual([art(9)]);
    expect(result.current.view).toBe("wall");
  });

  it("saves and unsaves, writing to localStorage on every change", async () => {
    const { result } = await ready();
    act(() => result.current.toggleSave(art(1)));
    expect(JSON.parse(localStorage.getItem(SAVED_KEY) ?? "null")).toEqual([art(1)]);
    act(() => result.current.toggleSave(art(1)));
    expect(JSON.parse(localStorage.getItem(SAVED_KEY) ?? "null")).toEqual([]);
  });

  it("takes the list another tab saved, so the next save does not erase it", async () => {
    const { result } = await ready();
    localStorage.setItem(SAVED_KEY, JSON.stringify([art(7)]));
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: SAVED_KEY })));
    act(() => result.current.toggleSave(art(1)));
    expect(JSON.parse(localStorage.getItem(SAVED_KEY) ?? "null")).toEqual([art(7), art(1)]);
  });

  it("reads saved artworks on start and drops invalid entries", async () => {
    localStorage.setItem(SAVED_KEY, JSON.stringify([art(5), { id: "x" }]));
    const { result } = await ready();
    expect(result.current.saved).toEqual([art(5)]);
  });

  it("keeps working when localStorage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = await ready();
    expect(result.current.saved).toEqual([]);
    act(() => result.current.toggleSave(art(1)));
    expect(result.current.saved).toEqual([art(1)]);
  });
});
