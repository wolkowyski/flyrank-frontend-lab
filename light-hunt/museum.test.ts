import { afterEach, describe, expect, it, vi } from "vitest";
import { searchArtworks, TIMEOUT_MS } from "./museum";
import { rawItem } from "./testData";

function stubFetch(response: Partial<Response> & { json?: () => Promise<unknown> }) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<unknown>>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return { url: () => new URL(fetchMock.mock.lastCall?.[0] ?? "") };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("searchArtworks", () => {
  it("sends the encoded query and the required parameters", async () => {
    const request = stubFetch({ ok: true, json: async () => ({ data: [] }) });
    await searchArtworks("starry night & moon", 5);
    const url = request.url();
    expect(url.origin + url.pathname).toBe("https://openaccess-api.clevelandart.org/api/artworks/");
    expect(url.searchParams.get("q")).toBe("starry night & moon");
    expect(url.searchParams.get("has_image")).toBe("1");
    expect(url.searchParams.get("limit")).toBe("5");
    expect(url.searchParams.get("fields")).toBe("id,title,creation_date,creators,technique,images,url");
  });

  it("uses a default limit of 20", async () => {
    const request = stubFetch({ ok: true, json: async () => ({ data: [] }) });
    await searchArtworks("lamp");
    expect(request.url().searchParams.get("limit")).toBe("20");
  });

  it("maps valid items and drops the ones that fail", async () => {
    stubFetch({ ok: true, json: async () => ({ data: [rawItem, { id: 2 }, null] }) });
    const result = await searchArtworks("lantern");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 1,
      title: "Lantern at night",
      artist: "Vincent van Gogh (Dutch, 1853-1890)",
    });
  });

  it("throws a readable error when the request fails", async () => {
    stubFetch({ ok: false, status: 503 });
    await expect(searchArtworks("lamp")).rejects.toThrow(/503/);
  });

  it("throws a readable error when data is not an array", async () => {
    stubFetch({ ok: true, json: async () => ({ data: "nope" }) });
    await expect(searchArtworks("lamp")).rejects.toThrow(/unexpected response/);
    stubFetch({ ok: true, json: async () => null });
    await expect(searchArtworks("lamp")).rejects.toThrow(/unexpected response/);
  });

  it("explains a network failure instead of passing on the browser's message", async () => {
    vi.stubGlobal("fetch", vi.fn<() => Promise<Response>>().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(searchArtworks("lamp")).rejects.toThrow(/could not reach the museum/i);
  });

  it("gives up on a museum that never answers", async () => {
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort(new DOMException("time is up", "TimeoutError")));
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) => init.signal?.aborted && reject(init.signal.reason as Error)),
    );
    await expect(searchArtworks("lamp")).rejects.toThrow(/could not reach the museum/i);
    expect(AbortSignal.timeout).toHaveBeenCalledWith(TIMEOUT_MS);
  });

  it("treats a body that is not JSON as an unexpected response", async () => {
    stubFetch({ ok: true, json: async () => JSON.parse("<!doctype html>") });
    await expect(searchArtworks("lamp")).rejects.toThrow(/unexpected response/);
  });
});
