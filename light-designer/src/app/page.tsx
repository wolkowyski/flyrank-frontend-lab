import { connection } from "next/server";
import { Suspense } from "react";
import { Designer } from "@/components/Designer";
import { PageIntro } from "@/components/PageIntro";
import { MODEL_LABEL } from "@/lib/ai/config";
import { readEnv } from "@/lib/env";

// Read at request time, not at build time: the deployment's key (or CHAT_MODE) decides, and the
// static shell must not freeze whatever the build machine had.
async function ModelNotice() {
  await connection();
  const mode = readEnv().chatMode;
  return (
    <p
      className={
        mode === "demo"
          ? "border-2 border-node-frontend px-3 py-1 text-(length:--step--1) font-semibold text-node-frontend"
          : "text-(length:--step--1) text-graphite"
      }
    >
      {mode === "demo" ? "Demo mode: answers come from fixed rules, not AI." : `Answering: ${MODEL_LABEL.groq}`}
    </p>
  );
}

export default function DesignerPage() {
  return (
    <>
      <PageIntro title="Describe a light">
        Tell the designer the mood you want, like warm light to read by or something calm that breathes, and it answers
        with a light for the strip behind my monitor.
      </PageIntro>
      <Designer
        modelNotice={
          <Suspense fallback={<p className="text-(length:--step--1) text-graphite">Checking the model…</p>}>
            <ModelNotice />
          </Suspense>
        }
      />
    </>
  );
}
