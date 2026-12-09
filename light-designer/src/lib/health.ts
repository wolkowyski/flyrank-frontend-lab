import { cacheLife } from "next/cache";
import { latestRun, type CiRun } from "./ci";
import { readEnv } from "./env";

export type CiCheck = { ok: true; run: CiRun } | { ok: false; error: string };

// GitHub allows 60 unauthenticated requests an hour per IP, and Vercel's IPs are shared, so the
// answer is cached for minutes instead of fetched on every visit.
export async function checkCi(repo = readEnv().statusRepo): Promise<CiCheck> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/actions/runs?branch=main&per_page=1`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "light-designer" },
    });
    if (!response.ok) return { ok: false, error: `GitHub answered HTTP ${response.status}.` };
    const run = latestRun(await response.json());
    return run ? { ok: true, run } : { ok: false, error: "GitHub listed no CI runs on main." };
  } catch {
    return { ok: false, error: "Could not reach GitHub." };
  }
}
