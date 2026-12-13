import { connection } from "next/server";
import { Suspense } from "react";
import { Chat } from "@/components/chat/Chat";
import { PageIntro } from "@/components/PageIntro";
import { Strip } from "@/components/Strip";
import { MODEL_LABEL } from "@/lib/ai/config";
import { readEnv } from "@/lib/env";

const OFF = Array<null>(24).fill(null);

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
      <Chat
        modelNotice={
          <Suspense fallback={<p className="text-(length:--step--1) text-graphite">Checking the model…</p>}>
            <ModelNotice />
          </Suspense>
        }
      />
      <section aria-labelledby="preview" className="mt-12">
        <h2 id="preview" className="text-(length:--step-2)">
          Preview
        </h2>
        <p className="mt-2 text-graphite">
          The strip stays dark for now: the designer turns its answers into scenes for the strip in FE-07.
        </p>
        <div className="mt-4">
          <Strip colors={OFF} label="LED strip preview, all 24 lights off" />
        </div>
      </section>
    </>
  );
}
