import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

/*
  Modal dialog, built against the WAI-ARIA Authoring Practices "Dialog (Modal)" pattern:
  https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/

  - role="dialog" + aria-modal="true", named by its title and described by its description.
  - On open, focus moves into the dialog (to `initialFocus` or the first focusable element).
  - Tab and Shift+Tab wrap inside the dialog. The rest of the page gets the `inert` attribute,
    so it cannot be clicked, focused or read by a screen reader while the dialog is open.
  - Escape closes it, and so does a left click on the backdrop.
  - On close, focus goes back to the element that opened it.
*/

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: ReactNode;
  /** The element outside the dialog that gets `inert` while it is open. */
  background: RefObject<HTMLElement | null>;
  initialFocus?: RefObject<HTMLElement | null>;
}

export function Modal({ open, onClose, title, description, children, background, initialFocus }: ModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const outside = background.current;
    const { overflow, paddingRight } = document.body.style;
    // Hiding the scrollbar makes the page jump sideways by its width. Pad the body by the same
    // amount so nothing moves (react-remove-scroll does this for shadcn/ui; see NOTES.md).
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;

    outside?.setAttribute("inert", "");
    document.body.style.overflow = "hidden"; // the page behind should not scroll under the dialog
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    const first = initialFocus?.current ?? dialog.current?.querySelector<HTMLElement>(FOCUSABLE) ?? dialog.current;
    first?.focus();

    // Keys are handled on the document, not on the dialog element. If the focused control is
    // removed while the dialog is open, focus falls to <body>; a listener on the dialog would
    // then miss Escape and Tab, and the user would be stuck.
    function onKeyDown(event: KeyboardEvent) {
      const box = dialog.current;
      if (!box) return;
      if (event.key === "Escape") {
        // While an input method (Japanese, Chinese, Korean...) is composing text, Escape cancels
        // the composition. It must not also close the dialog and throw the text away.
        if (event.isComposing) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      if (!firstItem || !lastItem) {
        event.preventDefault();
        box.focus();
      } else if (!box.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? lastItem : firstItem).focus();
      } else if (event.shiftKey && (active === firstItem || active === box)) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && active === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      outside?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      // Return focus to whatever opened the dialog, if it is still on the page.
      if (opener?.isConnected) opener.focus();
    };
  }, [open, background, initialFocus]);

  if (!open) return null;

  return (
    // The backdrop click is a mouse shortcut; Escape is the keyboard way to do the same, so this
    // handler does not need a role of its own.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="modal-backdrop"
      // Only a plain left click on the backdrop closes. A right click opens the context menu and
      // should not throw away what was typed (Radix ignores it too; see NOTES.md).
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget || e.button !== 0 || e.ctrlKey) return;
        // The browser moves focus after a mouse press, and would take it from the opener again.
        e.preventDefault();
        onCloseRef.current();
      }}
    >
      <div
        ref={dialog}
        className="modal"
        // A native <dialog> with showModal() would give most of this for free, and is what I would
        // use in production. Here the point was to build the APG pattern myself (see NOTES.md).
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        <p id={descriptionId} className="modal-description">
          {description}
        </p>
        {children}
      </div>
    </div>
  );
}
