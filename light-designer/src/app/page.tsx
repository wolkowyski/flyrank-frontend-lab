import { PageIntro } from "@/components/PageIntro";
import { Strip } from "@/components/Strip";

const OFF = Array<null>(24).fill(null);

export default function DesignerPage() {
  return (
    <>
      <PageIntro title="Describe a light" task="FE-06">
        Tell the designer the mood you want, like warm light to read by or something calm that breathes, and it answers
        with a scene for the strip behind my monitor.
      </PageIntro>
      <section aria-labelledby="preview" className="mt-10">
        <h2 id="preview" className="text-(length:--step-2)">
          Preview
        </h2>
        <p className="mt-2 text-graphite">The strip stays dark until the designer proposes a scene.</p>
        <div className="mt-4">
          <Strip colors={OFF} label="LED strip preview, all 24 lights off" />
        </div>
      </section>
    </>
  );
}
