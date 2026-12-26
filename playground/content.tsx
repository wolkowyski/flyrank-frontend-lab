import { useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import type { TabItem } from "./components/Tabs";

/*
  Content shared by the hand-built components and the shadcn/ui ones, so the two sides of the
  page differ only in the component code, never in what they show.
*/

export const PLAYGROUND_URL = "https://github.com/wolkowyski/flyrank-frontend-lab/tree/main/playground";

export const TRACKS: TabItem[] = [
  {
    id: "ai-fluency",
    label: "AI Fluency",
    content: (
      <>
        <p className="track-state track-state-done">Certificate earned</p>
        <p>Working with AI tools as a collaborator: delegating, describing the task, judging the output.</p>
      </>
    ),
  },
  {
    id: "backend",
    label: "Backend",
    content: (
      <>
        <p className="track-state track-state-done">Certificate earned</p>
        <p>APIs, data and deploys. The capstone is a public repository with tests and CI.</p>
      </>
    ),
  },
  {
    id: "frontend",
    label: "Frontend",
    content: (
      <>
        <p className="track-state">In progress</p>
        <p>
          Five assignments, each one a page in this lab. This page is one of them: accessible components built by hand.
        </p>
      </>
    ),
  },
];

export const COPIED = "Copied the link to your clipboard.";

export interface CopyLinkFormProps {
  /** Called once the link is on the clipboard, so the page can close the dialog and say so. */
  onCopied: () => void;
  /** The Cancel control. Each dialog brings its own, because each closes in its own way. */
  cancel: ReactNode;
  submit: ReactNode;
  linkRef?: RefObject<HTMLInputElement | null>;
}

/** The form inside both dialogs: the link to send, an optional note, and a real copy action. */
export function CopyLinkForm({ onCopied, cancel, submit, linkRef }: CopyLinkFormProps) {
  const [link, setLink] = useState(PLAYGROUND_URL);
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const linkId = useId();
  const noteId = useId();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = note.trim() ? `${link.trim()}\n\n${note.trim()}` : link.trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard access can be refused (no permission, insecure context). The dialog stays open,
      // with the note still in it, and leaves the link selected and ready to copy by hand.
      setFailed(true);
      const field = form.current?.querySelector("input");
      field?.focus();
      field?.select();
      return;
    }
    onCopied();
  }

  return (
    <form ref={form} className="copy-form" onSubmit={onSubmit}>
      <div className="form-field">
        <label htmlFor={linkId}>Link</label>
        <input
          ref={linkRef}
          id={linkId}
          type="url"
          required
          value={link}
          onChange={(event) => setLink(event.target.value)}
          spellCheck={false}
        />
      </div>
      <div className="form-field">
        <label htmlFor={noteId}>
          Note <span className="form-optional">(optional)</span>
        </label>
        <textarea id={noteId} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {failed ? (
        <p role="alert" className="form-error">
          Could not copy. The link above is selected: copy it yourself.
        </p>
      ) : null}
      <div className="form-actions">
        {cancel}
        {submit}
      </div>
    </form>
  );
}
