import { Suspense } from "react";
import { PageIntro } from "@/components/PageIntro";
import { SavedScenes, ScenesShell } from "@/components/SavedScenes";

export default function ScenesLayout({ children }: LayoutProps<"/scenes">) {
  return (
    <>
      <PageIntro title="Saved scenes">
        The lights you kept, one LED each, ready for the strip again. They stay in this browser.
      </PageIntro>
      {/* Which scene is open is in the address, known only at request time, so it streams in. */}
      <Suspense fallback={<ScenesShell />}>
        <SavedScenes />
      </Suspense>
      {children}
    </>
  );
}
