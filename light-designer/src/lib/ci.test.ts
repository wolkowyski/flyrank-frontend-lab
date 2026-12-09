import { describe, expect, it } from "vitest";
import { ciState, latestRun } from "./ci";

const run = {
  name: "CI",
  display_title: "feat: something",
  head_branch: "main",
  head_sha: "eccbfe5aa11",
  status: "completed",
  conclusion: "success",
  html_url: "https://github.com/o/r/actions/runs/1",
  updated_at: "2026-12-09T06:12:42Z",
};

describe("latestRun", () => {
  it("reads the newest run of GitHub's answer", () => {
    expect(latestRun({ total_count: 2, workflow_runs: [run, { ...run, head_sha: "older" }] })).toEqual({
      state: "passing",
      title: "feat: something",
      branch: "main",
      sha: "eccbfe5",
      url: "https://github.com/o/r/actions/runs/1",
      updatedAt: "2026-12-09T06:12:42Z",
    });
  });

  it("falls back to the workflow name when the run has no title", () => {
    expect(latestRun({ workflow_runs: [{ ...run, display_title: undefined }] })?.title).toBe("CI");
  });

  it.each([null, "text", {}, { workflow_runs: [] }, { workflow_runs: [{ ...run, html_url: 7 }] }])(
    "returns null for %j",
    (json) => {
      expect(latestRun(json)).toBeNull();
    },
  );
});

describe("ciState", () => {
  it.each([
    ["completed", "success", "passing"],
    ["completed", "failure", "failing"],
    ["completed", "timed_out", "failing"],
    ["completed", "cancelled", "unknown"],
    ["in_progress", "", "running"],
    ["queued", "", "running"],
    ["", "", "unknown"],
  ])("%s + %j is %s", (status, conclusion, state) => {
    expect(ciState(status, conclusion)).toBe(state);
  });
});
