import { connection } from "next/server";
import { Suspense } from "react";
import { About } from "@/components/About";
import { Designer } from "@/components/Designer";
import { PageIntro } from "@/components/PageIntro";
import { MODEL_LABEL } from "@/lib/ai/config";
import { readEnv } from "@/lib/env";

// Every state of the model notice, the loading one included, has the same box, so the
// conversation below does not move when the notice streams in (FE-08, layout shift).
const NOTICE_BOX = "rounded-lab border px-3 py-1 text-(length:--step--1)";

// Read at request time, not at build time: the deployment's key (or CHAT_MODE) decides, and the
// static shell must not freeze whatever the build machine had.
async function ModelNotice() {
  await connection();
  const mode = readEnv().chatMode;
  return (
    <p
      className={`${NOTICE_BOX} ${mode === "demo" ? "border-violet font-semibold text-violet" : "border-transparent text-graphite"}`}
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
          <Suspense fallback={<p className={`${NOTICE_BOX} border-transparent text-graphite`}>Checking the model…</p>}>
            <ModelNotice />
          </Suspense>
        }
      />
      <About />
    </>
  );
}
