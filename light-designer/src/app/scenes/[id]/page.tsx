import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/PageIntro";

export const metadata: Metadata = { title: "Scene" };

// The id is only known at request time, so this part streams in after the static shell.
async function SceneTitle({ params }: { params: PageProps<"/scenes/[id]">["params"] }) {
  const { id } = await params;
  return `Scene “${decodeURIComponent(id)}”`;
}

export default function ScenePage({ params }: PageProps<"/scenes/[id]">) {
  return (
    <>
      <PageIntro
        title={
          <Suspense fallback="Scene">
            <SceneTitle params={params} />
          </Suspense>
        }
        task="a later assignment"
      >
        One saved scene: its colors, mode, speed and brightness, the protocol frames it sends, and a button to apply it
        that asks first.
      </PageIntro>
    </>
  );
}
