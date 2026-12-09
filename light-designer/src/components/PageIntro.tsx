type PageIntroProps = { title: React.ReactNode; children: React.ReactNode; task?: string };

/** The heading block every screen starts with; `task` names the assignment that fills it in. */
export function PageIntro({ title, children, task }: PageIntroProps) {
  return (
    // .intro comes from the lab's tokens, so the headings match every other assignment page.
    <div className="intro">
      <h1>{title}</h1>
      <p>{children}</p>
      {task && (
        <p className="mt-4 inline-block border-2 border-node-frontend px-3 py-1 text-(length:--step--1) font-semibold text-node-frontend">
          Placeholder · built in {task}
        </p>
      )}
    </div>
  );
}
