// Every setting the app reads from the environment, in one place. None is a secret and none is
// required: the defaults are what the public deployment uses. See .env.example.

export type Deployment = "production" | "preview" | "development";

export type AppEnv = {
  /** GitHub repository whose CI the health page reports, as "owner/name". */
  statusRepo: string;
  deployment: Deployment;
  /** Set by Vercel on its builds; null when running locally. */
  commit: string | null;
  branch: string | null;
};

const DEFAULT_REPO = "wolkowyski/flyrank-frontend-lab";
const REPO = /^[\w.-]+\/[\w.-]+$/;
const DEPLOYMENTS: readonly Deployment[] = ["production", "preview", "development"];

type Env = Record<string, string | undefined>;

// A wrong value is a configuration mistake, so it fails the build loudly instead of being guessed.
export function readEnv(env: Env = process.env): AppEnv {
  const statusRepo = env.STATUS_REPO?.trim() || DEFAULT_REPO;
  if (!REPO.test(statusRepo)) throw new Error(`STATUS_REPO must look like "owner/name", got "${statusRepo}"`);

  const vercelEnv = env.VERCEL_ENV ?? "development";
  const deployment = DEPLOYMENTS.find((d) => d === vercelEnv);
  if (!deployment) throw new Error(`VERCEL_ENV must be one of ${DEPLOYMENTS.join(", ")}, got "${vercelEnv}"`);

  return {
    statusRepo,
    deployment,
    commit: env.VERCEL_GIT_COMMIT_SHA || null,
    branch: env.VERCEL_GIT_COMMIT_REF || null,
  };
}
