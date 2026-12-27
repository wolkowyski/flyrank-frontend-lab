type PageIntroProps = { title: React.ReactNode; children: React.ReactNode };

/** The heading block every screen starts with. */
export function PageIntro({ title, children }: PageIntroProps) {
  return (
    // .intro comes from the lab's tokens, so the headings match every other assignment page.
    <div className="intro">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}
