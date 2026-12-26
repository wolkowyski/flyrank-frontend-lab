import { cacheLife } from "next/cache";
import { latestRun, type CiRun } from "./ci";

type CiCheck = { ok: true; run: CiRun } | { ok: false; error: string };

// GitHub allows 60 unauthenticated requests an hour per IP, and Vercel's IPs are shared, so the
// answer is cached for a couple of minutes instead of fetched on every visit. It has to expire in
// under 5: Next.js puts anything longer in the page it builds, and the first visitor after a quiet
// week was told that a run finished days ago was still running.
const CI_CACHE = { stale: 60, revalidate: 120, expire: 240 };

export async function checkCi(repo: string): Promise<CiCheck> {
  "use cache";
  cacheLife(CI_CACHE);
  try {
    // Only runs started by a push: Dependabot's own runs are on main too, and one of them would show
    // up here as the lab's CI.
    const response = await fetch(
      `https://api.github.com/repos/${repo}/actions/runs?branch=main&event=push&per_page=1`,
      {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "light-designer" },
      },
    );
    if (!response.ok) return { ok: false, error: `GitHub answered HTTP ${response.status}.` };
    const run = latestRun(await response.json());
    return run ? { ok: true, run } : { ok: false, error: "GitHub listed no CI runs on main." };
  } catch {
    return { ok: false, error: "Could not reach GitHub." };
  }
}
