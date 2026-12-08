# FE-04: the same feature, prompted twice

The feature: **saved scenes** for the strip bench (name the current settings, load them later,
delete them, survive a reload). Each round ran in a fresh Claude Code session and worktree.

- **Round 1** ([`drill/ronda-1-vaga`](https://github.com/wolkowyski/flyrank-frontend-lab/tree/drill/ronda-1-vaga)): "Agregá una forma de
  guardar escenas en el strip bench." I accepted the output as it was.
- **Round 2** ([`drill/ronda-2-precisa`](https://github.com/wolkowyski/flyrank-frontend-lab/tree/drill/ronda-2-precisa)): a prompt naming
  the files, the rules, the error copy, an example and the checks to run, in plan mode. Both
  prompts are in [`prompts.md`](prompts.md).

## What the diff shows

|                                  | Round 1                       | Round 2                                             |
| -------------------------------- | ----------------------------- | --------------------------------------------------- |
| Lines added (code + CSS / tests) | 264 / 90                      | 372 / 241                                           |
| Where the logic lives            | 86 new lines inside `App.tsx` | `scenes.ts` (pure) + `ScenePanel.tsx`; `App.tsx` +7 |
| Tests added                      | 6 unit, 1 e2e                 | 18 unit and component, 1 e2e (added by me)          |
| Session time                     | about 7 min                   | about 8.5 min, plan approval included               |

**Correctness.** Round 1 compares names with `toLowerCase()` only, so "Cálido" and "calido" are
two scenes, and a duplicate name silently replaces the older scene. There is no cap and the
storage key has no version. Round 2 ignores accents, rejects duplicates, caps the list at 8 and
versions the key.

**Edge cases.** In round 1 a name of only spaces passes `required`, is trimmed to nothing and
the click silently does nothing. Round 2 shows "Name the scene first". Both drop invalid stored
entries and survive blocked storage; only round 2 tells the user scenes will not persist.

**Accessibility.** Both announce actions in an `<output>` and keep focus after a delete. Only
round 2 ties errors to the field (`aria-invalid`, `aria-describedby`); round 1 has no errors.

**Review effort.** Round 1 passed every check, and still needed four behavior fixes before I would
ship it. Round 2 needed two commits: a rename and one end-to-end test.

## AI mistakes I caught

1. **Round 1** hard-coded `100` for speed and brightness instead of `SPEED_MAX` and
   `BRIGHTNESS_MAX`. Its own `/simplify` review caught it before the end of the round.
2. **Round 2** followed my prompt into a trap. I asked for `scenes.ts` and `Scenes.tsx`, which
   resolve to the same module on a case-insensitive disk. Instead of flagging the clash, the
   model imported `./Scenes.tsx` with its extension and turned on `allowImportingTsExtensions`.
   I renamed the component to `ScenePanel.tsx` and dropped the flag (`c27ad00`). A precise prompt
   can carry a precise mistake, and the model executed it.
3. **Round 2** skipped an end-to-end test because the prompt did not ask for one. Persistence
   across a reload can only be proven end to end, so I added it (`84cdb10`).

## Caveat

Both sessions loaded my global `CLAUDE.md` (TDD, `/simplify`), so round 1 was a lazy prompt, not
a blank model: that is why it still shipped tests. The rules this drill taught are now in the
repo's `CLAUDE.md`.
