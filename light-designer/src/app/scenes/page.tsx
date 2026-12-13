import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";

export const metadata: Metadata = { title: "Scenes" };

export default function ScenesPage() {
  return (
    <>
      <PageIntro title="Saved scenes" task="a later assignment">
        Scenes the designer proposed and you kept, ready to apply to the strip again.
      </PageIntro>
      <p className="mt-10">
        Nothing saved yet. <Link href="/">Describe a light</Link> to get your first scene.
      </p>
      <p className="mt-2 text-graphite">
        A scene opens at its own address, for example <Link href="/scenes/desk-glow">/scenes/desk-glow</Link>.
      </p>
    </>
  );
}
