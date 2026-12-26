# What shadcn/ui handled that mine did not

I built the modal dialog, tabs and disclosure first, from the WAI-ARIA Authoring Practices and
nothing else. Then I added the shadcn/ui Dialog and Tabs with its CLI and read the code
underneath them: the Radix primitives shadcn wraps. These notes come from that reading, not
from the docs.

Versions read: shadcn CLI 4.24.1, `radix-ui` 1.8.4, which ships `@radix-ui/react-dialog` 1.3.4
and `@radix-ui/react-tabs` 1.2.4. The dialog pulls in `react-focus-scope` 1.3.4,
`react-focus-guards` 1.2.2, `react-dismissable-layer` 1.2.4 and `react-remove-scroll` 2.7.2.

## Gaps I found and then fixed in mine

**1. Escape during IME composition.** `DismissableLayer` returns early from its Escape handler
when `event.isComposing` is true (or `keyCode` is 229). Someone typing Japanese, Chinese or
Korean presses Escape to cancel the text they are composing; my dialog closed instead and threw
the whole form away. Fixed with the same check, and a test fires a composing Escape.

**2. Keys stopped working when focus fell out.** My dialog listened for Escape and Tab on its
own element. If the focused control is removed (a button that replaces itself with a "Done"
message), focus drops to `<body>` and the dialog never sees another key: no Escape, no way back
in with Tab. Radix listens on the document (`DismissableLayer`) and watches the DOM with a
`MutationObserver` in `FocusScope`, moving focus back to the dialog when its focused node is
removed. Mine now listens on the document too, and Tab from `<body>` goes back into the dialog.
A test covers both.

**3. The page jumped sideways on open.** Setting `overflow: hidden` on the body removes the
scrollbar, so on Windows everything behind the dialog shifts right by its width.
`react-remove-scroll` measures the gap and pads for it. Mine now does the same in two lines.

**4. A right click on the backdrop closed the dialog.** Radix's `onPointerDownOutside` ignores
the right button and Ctrl+click (the Mac right click), because they open a context menu, not a
dismissal. Mine closed on any mouse button. Now only a plain left click closes it.

**5. A click on the backdrop lost the focus.** Mine gave it back to the opener, and then the browser
finished handling the mouse press and moved it to the page. Now the press stops there.

## Gaps I left, and why

**Everything else on the page is hidden by the dialog itself.** Radix portals the dialog to
`<body>` and calls `hideOthers`, which puts `aria-hidden` on every sibling. Mine asks the caller
for a `background` ref and makes that element `inert`, so the page has to be built with the
dialog outside that element. It works here, but it is an API that is easy to use wrong: render
the `<Modal>` inside the ref'd element and the dialog makes itself inert. A portal would fix it;
I left it to keep the component small, and noted it here instead.

**Focus enforcement, not only Tab handling.** `FocusScope` listens to `focusin` and `focusout`
on the document and pulls focus back whenever it lands outside, whatever moved it: a script, a
screen reader's virtual cursor, a click. Mine only handles the Tab key and relies on `inert` for
the rest. `useFocusGuards` adds two invisible focusable spans at the edges of the document so
those focus events fire reliably at the boundaries; mine has nothing like it.

**Nested layers.** `DismissableLayer` keeps a stack, and only the top layer answers Escape or an
outside click. A select menu or a popover inside my dialog would close the dialog along with
itself.

**Exit animation.** Radix's `Presence` keeps the content mounted until its closing animation
ends, using `data-state="closed"`. Mine unmounts at once, so it animates in but not out.

**Text selected on open.** `FocusScope` focuses the first field with `{ select: true }`, so the
link in the shadcn dialog opens selected and ready to replace. Mine puts the caret at the end.

**Touch scrolling.** `react-remove-scroll` also blocks wheel and touch scrolling outside the
dialog (with pinch zoom still allowed), which matters on iOS Safari, which has not always
honored `overflow: hidden` on the body. I did not test on an iPhone.

## Tabs

- Radix supports `orientation="vertical"` (Up and Down arrows), right-to-left reading through
  `dir` (Left and Right swap), and `activationMode="manual"`, where arrows only move focus and
  Enter or Space selects. Mine is horizontal, left-to-right, automatic only.
- Radix skips disabled tabs when moving with the arrows. Mine has no disabled tabs.
- Radix ignores the arrows when a modifier is down. Mine took Alt+Left, which is the browser's Back;
  now it leaves it alone too.
- One deliberate difference: Radix unmounts the content of hidden panels (`present && children`)
  unless `forceMount` is set, so state inside a panel is lost when you switch away. Mine keeps
  every panel mounted and uses `hidden`, which keeps state and suits three short panels.

## A gap on shadcn's side

The end-to-end tests run axe on every page, and it failed on the shadcn tabs, not on mine:
inactive triggers use `text-foreground/60`, which on `bg-muted` with this lab's colors is
4.01:1, under the 4.5:1 WCAG AA asks for small text. A copied component is still mine to check.
The demo passes `text-muted-foreground` (5.6:1) to each trigger.

Its dialog has no height limit either. On a phone on its side it was taller than the screen, and the
title and the buttons could not be reached. The demo adds `max-h` and `overflow-y-auto`.

## Where mine is stricter

In `react-dialog` 1.3.4 the only development warning is for a dialog with more than one title.
A dialog with no title at all renders without an accessible name and without a warning. In
mine, `title` and `description` are required props, so leaving one out fails the type check.

## What I would use in production

The native `<dialog>` element with `showModal()`. It gives the top layer, an inert page, Escape to
close and focus return without any of this code; oxlint even suggests it on my
`role="dialog"`. For a design system with menus inside dialogs, Radix, for the layer stack and
focus scope above. Building it by hand once is what made that source readable.

## Fitting shadcn/ui into a page that is not Tailwind

- Tailwind loads on this page only, without its preflight reset, so the hand-built components
  keep the lab's own base styles. Without preflight, buttons kept the system font and a grey
  background, so `shadcn.css` adds a few base rules, only on elements with `data-slot`.
- That broke at first: every shadcn tab lost its padding. A cascade layer's priority comes from
  where it is first named, and my `@layer base` came after Tailwind's `utilities` layer, so base
  won. Declaring `@layer theme, base, utilities;` before the imports fixed it.
- The CLI imported `cn` from a package of the same name (by shadcn) instead of writing
  `lib/utils.ts`, and generated code that needed `class-variance-authority` and `lucide-react`
  without installing them. I installed them pinned.
- I did not add `tw-animate-css`, so the shadcn dialog's `animate-in` classes do nothing and it
  opens without a transition.
