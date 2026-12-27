import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageIntro } from "@/components/PageIntro";
import { MODEL_LABEL } from "@/lib/ai/config";
import type { CiState } from "@/lib/ci";
import { readEnv } from "@/lib/env";
import { checkCi } from "@/lib/health";

export const metadata: Metadata = { title: "Health" };

const CI_LABEL: Record<CiState, string> = {
  passing: "Passing",
  failing: "Failing",
  running: "Running",
  unknown: "Unknown",
};

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-rule py-3 sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="font-semibold">{term}</dt>
      <dd className="m-0 min-w-0 break-words">{children}</dd>
    </div>
  );
}

async function CiRows({ repo }: { repo: string }) {
  const ci = await checkCi(repo);
  if (!ci.ok) {
    return (
      <Row term="Lab CI on main">
        <span className="font-semibold text-danger">Not available.</span> {ci.error} The app itself is up.
      </Row>
    );
  }
  const { run } = ci;
  return (
    <>
      <Row term="Lab CI on main">
        <span className={run.state === "failing" ? "font-semibold text-danger" : "font-semibold"}>
          {CI_LABEL[run.state]}
        </span>{" "}
        · <a href={run.url}>{run.title}</a>
      </Row>
      <Row term="Last run">
        <code>{run.sha}</code> on {run.branch}, updated {run.updatedAt.replace("T", " ").replace("Z", " UTC")}
      </Row>
    </>
  );
}

// Per request: whether this deployment has a model key is decided at run time, not at build time.
async function ChatModelRow() {
  await connection();
  return <Row term="Chat model">{MODEL_LABEL[readEnv().chatMode]}</Row>;
}

export default function HealthPage() {
  const env = readEnv();
  return (
    <>
      <PageIntro title="Health">
        Is the app up, which build is this, and is the lab behind it green. The CI status is fetched from GitHub and
        cached for a few minutes.
      </PageIntro>
      <dl className="mt-10 max-w-3xl border-b border-rule">
        <Row term="App">Up</Row>
        <Row term="Deployment">{env.deployment}</Row>
        <Row term="Build">
          {env.commit ? (
            <>
              <code>{env.commit.slice(0, 7)}</code> from {env.branch}
            </>
          ) : (
            "Local build, not deployed"
          )}
        </Row>
        <Suspense fallback={<Row term="Lab CI on main">Asking GitHub…</Row>}>
          <CiRows repo={env.statusRepo} />
        </Suspense>
        <Suspense fallback={<Row term="Chat model">Checking…</Row>}>
          <ChatModelRow />
        </Suspense>
      </dl>
      <p className="mt-6 text-graphite">
        The build and CI data, as JSON: <a href="/api/health">/api/health</a>.
      </p>
    </>
  );
}
