type PageIntroProps = { title: React.ReactNode; children: React.ReactNode; planned?: boolean };

/** The heading block every screen starts with; `planned` marks the ones the spec has and the app does not yet. */
export function PageIntro({ title, children, planned = false }: PageIntroProps) {
  return (
    // .intro comes from the lab's tokens, so the headings match every other assignment page.
    <div className="intro">
      <h1>{title}</h1>
      <p>{children}</p>
      {planned && (
        <p className="mt-4 inline-block rounded-lab border border-violet px-3 py-1 text-(length:--step--1) font-semibold text-violet">
          In the spec, not built yet
        </p>
      )}
    </div>
  );
}
