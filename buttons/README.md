# Buttons with a brain

Week 6 assignment: one button, or a small set, that walks through its whole lifecycle with
intentional motion.

Live: https://wolkowyski.github.io/flyrank-frontend-lab/buttons/

## What is on the page

- **Send**, in a chat composer. Disabled with a visible reason while the message is empty.
  On success the message appears above and the box clears, unless you are already typing the next
  one.
- **Deploy**, a second button with the same motion language and longer timings. Two buttons
  built from one component and one set of tokens show it is a system, not a one-off.
- **Next request** decides how the fake request ends: random (fails 1 time in 5, as the brief
  asks), always succeed or always fail, so reviewers can see each state on demand.
- **A map of states** under each button, drawn from the machine: the state it is in is filled, and the
  arrows that leave it are dark. A test checks every arrow against `machine.ts`.
- **State log** lists every phase change with its time, and each button counts the clicks it
  dropped while busy.

## States

`idle → (hover/focus) → pressed → loading → success | error → idle`, plus `disabled`.

The logic is a pure state machine in [`machine.ts`](machine.ts). An event that does not belong
to the current phase is ignored, so a click while loading is counted and dropped instead of
starting a second request. The hook keeps a synchronous copy of the machine in a ref because
React may batch two fast clicks into one render.

## Timing and easing

| Moment         | Duration                     | Easing          | Why                                                                                                                  |
| -------------- | ---------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Press          | 90 ms                        | ease-out        | Under 100 ms reads as instant, so the press feels physical.                                                          |
| Label leaving  | 140 ms                       | ease-in         | The old label speeds up as it leaves; an exit should not hold attention.                                             |
| Label entering | 240 ms                       | ease-out        | The new label slows down where the eye lands. Longer than the exit so the two overlap and the button is never empty. |
| Color change   | 220 ms                       | ease-out        | Each phase has its own colored layer and only their opacity changes.                                                 |
| Success check  | 320 ms                       | small overshoot | The only playful moment, kept for success.                                                                           |
| Error shake    | 360 ms, once                 | ease-in-out     | Felt once, then still. The red stays after the shake ends.                                                           |
| Success hold   | 1.4 s (Send), 1.8 s (Deploy) | none            | Long enough to read the result before the button resets.                                                             |

## Rules I held to

- Only `transform` and `opacity` animate. The labels share one grid cell, so the button is as
  wide as its longest label and never animates its width.
- Interruptible: CSS transitions start again from wherever they are, and the shake restarts on
  every new failure through a React `key`.
- Keyboard: the button keeps focus while it works (`aria-disabled` instead of `disabled`), the
  focus ring is always visible, and Enter in the message box sends (not while an input method is
  composing a word).
- Screen readers hear each phase through an `<output>` live region, including why it failed.
- `prefers-reduced-motion: reduce` removes movement (no slide, shake, spin or overshoot) and
  keeps every color, icon and label change.

## Tests

`machine.test.ts` covers the transitions; `App.test.tsx` covers the page by role and label:
send, dropped clicks, retry after failure, the disabled reason and the log.
