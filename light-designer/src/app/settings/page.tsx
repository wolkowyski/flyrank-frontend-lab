import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageIntro } from "@/components/PageIntro";
import { MODEL_ID } from "@/lib/ai/config";
import { readEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Settings" };

// The deployment decides the engine (a Groq key or not), so it is read per request.
async function ModelDetails() {
  await connection();
  if (readEnv().chatMode === "demo") {
    return (
      <p>
        <strong>Demo mode.</strong> This deployment has no model key, or demo mode is forced, so answers come from a few
        fixed rules on the server. It is not AI: it streams a prepared answer word by word, through the same route and
        stop button as the real model.
      </p>
    );
  }
  return (
    <p>
      <strong>
        <code>{MODEL_ID}</code> on Groq.
      </strong>{" "}
      An open-weight model on Groq&apos;s free tier, called from this app&apos;s server. The key stays on the server;
      the browser only talks to <code>/api/chat</code>.
    </p>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageIntro title="Settings">Which model answers, and how. Nothing here costs anyone anything.</PageIntro>
      <section aria-labelledby="model" className="mt-10 max-w-(--measure)">
        <h2 id="model" className="text-(length:--step-2)">
          Model
        </h2>
        <div className="mt-2">
          <Suspense fallback={<p>Checking the model…</p>}>
            <ModelDetails />
          </Suspense>
        </div>
      </section>
    </>
  );
}
