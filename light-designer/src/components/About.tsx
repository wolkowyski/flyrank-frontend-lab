const REPO = "https://github.com/wolkowyski/flyrank-frontend-lab/blob/main/light-designer";

const NOTES = [
  {
    title: "The assignment",
    text: "Seven of the track's fifteen: a skeleton on Vercel, a streaming chat, tool results drawn as components, every error with its screen, tests, an audit and a production release.",
  },
  {
    title: "How it works",
    text: "The model never writes to the strip. It calls a tool on the server, the server checks each value and builds the frames, and the card shows them. Nothing lights up until you press Apply.",
  },
  {
    title: "Try to break it",
    text: "Press Stop halfway, go offline in the middle of an answer, or ask for something odd. Each failure says what happened, and Retry sends the message again.",
  },
];

/** The notes under the designer, drawn like the ones under every piece of the lab. */
export function About() {
  return (
    <section className="about w-full" aria-labelledby="about-title">
      <h2 id="about-title">About this piece</h2>
      <div className="about-notes">
        {NOTES.map(({ title, text }) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <p className="about-links">
        <a href={`${REPO}/README.md`}>How it is built</a>
        <a href={`${REPO}/AUDIT.md`}>The audit</a>
        <a href="https://wolkowyski.github.io/flyrank-frontend-lab/">The other pieces</a>
      </p>
    </section>
  );
}
