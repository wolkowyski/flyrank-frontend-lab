import { useRef, useState } from "react";
import { Disclosure } from "./components/Disclosure";
import { Modal } from "./components/Modal";
import { Tabs } from "./components/Tabs";
import { copyMessage, CopyLinkForm, TRACKS, type CopyResult } from "./content";
import { ShadcnDemo } from "./shadcn/ShadcnDemo";

const NOTES_URL = "https://github.com/wolkowyski/flyrank-frontend-lab/blob/main/playground/NOTES.md";

const KEYS: { keys: string[]; where: string; does: string }[] = [
  { keys: ["Tab"], where: "Tabs", does: "Moves from the selected tab straight into its panel" },
  { keys: ["←", "→"], where: "Tabs", does: "Selects the previous or next tab, wrapping at the ends" },
  { keys: ["Home", "End"], where: "Tabs", does: "Selects the first or last tab" },
  { keys: ["Enter", "Space"], where: "Disclosure", does: "Shows or hides the section" },
  { keys: ["Tab", "Shift Tab"], where: "Dialog", does: "Cycles through the dialog's controls and never leaves it" },
  { keys: ["Esc"], where: "Dialog", does: "Closes it and puts focus back on the button that opened it" },
];

export function App() {
  const page = useRef<HTMLDivElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<CopyResult | null>(null);

  return (
    <>
      {/* Everything except the hand-built dialog lives here, so it can be made inert in one go. */}
      <div ref={page}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="lab-bar">
          <span className="lab-node">Frontend lab, week 4</span>
          <a href="../">All five pieces</a>
        </header>

        <main id="main" className="page">
          <div className="intro">
            <h1>Accessible components, by hand</h1>
            <p>
              Tabs, a disclosure and a modal dialog written against the WAI-ARIA Authoring Practices, with no component
              library. Next to them, the same tabs and dialog from shadcn/ui. Try both with only a keyboard.
            </p>
          </div>

          <div className="compare">
            <section className="side side-own" aria-labelledby="own-heading">
              <h2 id="own-heading">Built by hand</h2>
              <p className="side-note">Three components, about 270 lines with comments, no dependencies.</p>

              <div className="side-stack">
                <Tabs label="FlyRank tracks" items={TRACKS} />

                <div className="disclosures">
                  <Disclosure title="What counts toward a certificate">
                    <p>
                      Five assignments from the track and one accepted capstone. A capstone can count for more than one
                      track.
                    </p>
                  </Disclosure>
                  <Disclosure title="Why not just use a library">
                    <p>
                      To know what a library is doing for me. Writing these first made the shadcn/ui source readable,
                      and the notes list what it handles that mine did not.
                    </p>
                  </Disclosure>
                </div>

                <div className="dialog-row">
                  <button
                    type="button"
                    className="solid-button"
                    onClick={() => {
                      setResult(null);
                      setOpen(true);
                    }}
                  >
                    Copy the link to this piece
                  </button>
                  <output className="copy-status">{copyMessage(result)}</output>
                </div>
              </div>
            </section>

            <section className="side side-library" aria-labelledby="library-heading">
              <h2 id="library-heading">shadcn/ui, for comparison</h2>
              <p className="side-note">Radix primitives underneath: the dialog alone has 14 direct dependencies.</p>
              <ShadcnDemo />
            </section>
          </div>

          <section className="keys" aria-labelledby="keys-heading">
            <h2 id="keys-heading">Keys to try</h2>
            <table>
              <thead>
                <tr>
                  <th scope="col">Keys</th>
                  <th scope="col">In</th>
                  <th scope="col">What happens</th>
                </tr>
              </thead>
              <tbody>
                {KEYS.map((row) => (
                  <tr key={`${row.where}-${row.keys.join("-")}`}>
                    <td>
                      {row.keys.map((key, index) => (
                        <span key={key}>
                          {index > 0 && " "}
                          <kbd>{key}</kbd>
                        </span>
                      ))}
                    </td>
                    <td>{row.where}</td>
                    <td>{row.does}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="keys-notes">
              <a href={NOTES_URL}>What shadcn/ui handled that mine did not</a>, read from its source.
            </p>
          </section>
        </main>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Copy the submission link"
        description="The link goes to your clipboard. Add a note if the reviewer should know something first."
        background={page}
        initialFocus={linkField}
      >
        <CopyLinkForm
          linkRef={linkField}
          onDone={(value) => {
            setResult(value);
            setOpen(false);
          }}
          cancel={
            <button type="button" className="ghost-button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          }
          submit={
            <button type="submit" className="solid-button">
              Copy link
            </button>
          }
        />
      </Modal>
    </>
  );
}
