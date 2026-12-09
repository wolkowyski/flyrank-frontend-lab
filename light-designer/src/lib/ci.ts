// Pure parsing of GitHub's "list workflow runs" answer, so the health page can be tested
// without the network. https://docs.github.com/rest/actions/workflow-runs

export type CiState = "passing" | "failing" | "running" | "unknown";

export type CiRun = {
  state: CiState;
  title: string;
  branch: string;
  sha: string;
  url: string;
  updatedAt: string;
};

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");

export function ciState(status: string, conclusion: string): CiState {
  if (status !== "completed") return status ? "running" : "unknown";
  if (conclusion === "success") return "passing";
  if (conclusion === "failure" || conclusion === "timed_out") return "failing";
  return "unknown";
}

/** The newest run in the answer, or null when the answer has none or is not GitHub's shape. */
export function latestRun(json: unknown): CiRun | null {
  const runs = isRec(json) && Array.isArray(json.workflow_runs) ? json.workflow_runs : [];
  const run: unknown = runs[0];
  if (!isRec(run) || !str(run.html_url) || !str(run.head_sha)) return null;
  return {
    state: ciState(str(run.status), str(run.conclusion)),
    title: str(run.display_title) || str(run.name),
    branch: str(run.head_branch),
    sha: str(run.head_sha).slice(0, 7),
    url: str(run.html_url),
    updatedAt: str(run.updated_at),
  };
}
