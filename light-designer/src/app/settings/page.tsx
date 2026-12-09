import type { Metadata } from "next";
import { BrowserAi } from "@/components/BrowserAi";
import { PageIntro } from "@/components/PageIntro";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageIntro title="Settings" task="FE-06">
        Which model answers, and how. Everything here is free: no keys, no accounts.
      </PageIntro>
      <section aria-labelledby="model" className="mt-10">
        <h2 id="model" className="text-(length:--step-2)">
          Model
        </h2>
        <div className="mt-2">
          <BrowserAi />
        </div>
      </section>
    </>
  );
}
