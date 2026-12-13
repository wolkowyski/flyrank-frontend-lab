// Every setting the app reads from the environment, in one place. See .env.example.

const DEPLOYMENTS = ["production", "preview", "development"] as const;

/** "groq" when a Groq key is configured; "demo" without one, or when CHAT_MODE=demo forces it. */
export type ChatMode = "groq" | "demo";

type AppEnv = {
  /** GitHub repository whose CI the health page reports, as "owner/name". */
  statusRepo: string;
  deployment: (typeof DEPLOYMENTS)[number];
  /** Set by Vercel on its builds; null when running locally. */
  commit: string | null;
  branch: string | null;
  /** Which engine answers the chat. The key itself never leaves this module's caller, the server. */
  chatMode: ChatMode;
};

const DEFAULT_REPO = "wolkowyski/flyrank-frontend-lab";
const REPO = /^[\w.-]+\/[\w.-]+$/;

type Env = Record<string, string | undefined>;

// A wrong value is a configuration mistake, so it fails the build loudly instead of being guessed.
export function readEnv(env: Env = process.env): AppEnv {
  const statusRepo = env.STATUS_REPO?.trim() || DEFAULT_REPO;
  if (!REPO.test(statusRepo)) throw new Error(`STATUS_REPO must look like "owner/name", got "${statusRepo}"`);

  const vercelEnv = env.VERCEL_ENV ?? "development";
  const deployment = DEPLOYMENTS.find((d) => d === vercelEnv);
  if (!deployment) throw new Error(`VERCEL_ENV must be one of ${DEPLOYMENTS.join(", ")}, got "${vercelEnv}"`);

  const forced = env.CHAT_MODE?.trim();
  if (forced && forced !== "demo") throw new Error(`CHAT_MODE can only be "demo" (or unset), got "${forced}"`);

  return {
    statusRepo,
    deployment,
    commit: env.VERCEL_GIT_COMMIT_SHA || null,
    branch: env.VERCEL_GIT_COMMIT_REF || null,
    chatMode: forced === "demo" || !env.GROQ_API_KEY?.trim() ? "demo" : "groq",
  };
}
