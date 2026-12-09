import { readEnv } from "@/lib/env";
import { checkCi } from "@/lib/health";

// For uptime checks and scripts. "ok" means the app answers; the lab's CI is reported, not required.
export async function GET() {
  const env = readEnv();
  return Response.json({
    status: "ok",
    deployment: env.deployment,
    commit: env.commit,
    branch: env.branch,
    ci: await checkCi(env.statusRepo),
  });
}
