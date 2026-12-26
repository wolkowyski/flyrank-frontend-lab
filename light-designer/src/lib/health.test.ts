import { afterEach, expect, it, vi } from "vitest";
import { checkCi } from "./health";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

afterEach(() => vi.unstubAllGlobals());

const run = (name: string) => ({
  display_title: name,
  head_branch: "main",
  head_sha: "8481f1b27b1",
  status: "completed",
  conclusion: "success",
  html_url: "https://github.com/o/r/actions/runs/1",
  updated_at: "2026-12-26T22:52:05Z",
});

it("reports the run of the last push, not one Dependabot started on main", async () => {
  // GitHub's answer: newest first, narrowed by the event when the address names one.
  vi.stubGlobal("fetch", async (address: string) => {
    const event = new URL(address).searchParams.get("event");
    return Response.json({
      workflow_runs: event === "push" ? [run("My change")] : [run("Update #18"), run("My change")],
    });
  });
  expect(await checkCi("o/r")).toMatchObject({ ok: true, run: { title: "My change" } });
});
