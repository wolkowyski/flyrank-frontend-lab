import { useId, useState, type ReactNode } from "react";

/*
  Disclosure, built against the WAI-ARIA Authoring Practices "Disclosure (Show/Hide)" pattern:
  https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/

  - A real <button>, so Enter and Space work without any key handling of my own.
  - aria-expanded says whether the content is shown; aria-controls points at it.
  - The content uses the `hidden` attribute, so when collapsed it is gone for everyone: not
    visible, not focusable, not read.
  - The heading wraps the button, so the section still shows up in a screen reader's list of
    headings.
*/

export interface DisclosureProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function Disclosure({ title, children, defaultOpen = false }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className="disclosure">
      <h3 className="disclosure-heading">
        <button
          type="button"
          className="disclosure-button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
        >
          <svg className="disclosure-chevron" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M5.5 3.5L10 8l-4.5 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {title}
        </button>
      </h3>
      <div id={contentId} className="disclosure-content" hidden={!open}>
        {children}
      </div>
    </div>
  );
}
