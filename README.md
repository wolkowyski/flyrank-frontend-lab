# FlyRank Frontend Lab

[![CI](https://github.com/wolkowyski/flyrank-frontend-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/wolkowyski/flyrank-frontend-lab/actions/workflows/ci.yml)

My assignments for the Front-end AI Engineering track of the FlyRank AI internship.
I come from backend work, so each piece here is a small frontend problem solved on purpose:
state you can see, motion with a reason, 3D that loads responsibly and components that work
from the keyboard.

Live site: https://wolkowyski.github.io/flyrank-frontend-lab/

## The pieces

| Week | Piece                                                                                           | What it shows                                                                                    | Notes                                      |
| ---- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 1    | This repository                                                                                 | License, `CLAUDE.md` with the stack and rules, Conventional Commits from day one                 | [README critique](docs/fe-01/README.md)    |
| 2    | [Saved scenes, built twice](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/)     | The same feature from a one-line prompt and from a spec, compared diff by diff                   | [WORKFLOW.md](docs/fe-04/WORKFLOW.md)      |
| 3    | [Light hunt](https://wolkowyski.github.io/flyrank-frontend-lab/light-hunt/)                     | A React app built with AI from small, bounded prompts: museum search, a random wall, saved works | [Prompts and fixes](light-hunt/README.md)  |
| 3    | [Light designer](https://light-designer-rouge.vercel.app/)                                      | The AI app's skeleton on Vercel: every screen routed, a health page with fetched data, previews  | [Spec](light-designer/SPEC.md)             |
| 4    | [Accessible components, by hand](https://wolkowyski.github.io/flyrank-frontend-lab/playground/) | Modal, tabs and disclosure from the WAI-ARIA patterns, next to shadcn/ui                         | [What shadcn handled](playground/NOTES.md) |
| 6    | [Buttons with a brain](https://wolkowyski.github.io/flyrank-frontend-lab/buttons/)              | Send and Deploy buttons with every state visible and interruptible motion                        | [Timing notes](buttons/README.md)          |
| 7    | [Strip bench](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/)                   | My LED strip in React Three Fiber, driven by the real BLEDOM protocol                            | [Performance note](strip-bench/README.md)  |
| 8    | [Signature hero](https://wolkowyski.github.io/flyrank-frontend-lab/hero/)                       | A full-screen fragment shader written from scratch on WebGL2                                     | [Commented shader](hero/hero.frag)         |

## How quality is checked

Every push runs the same checks in [GitHub Actions](.github/workflows/ci.yml), and `main` only
deploys to GitHub Pages when all of them pass:

- **Format and lint**: Prettier, and oxlint with the React, jsx-a11y and Vitest plugins, warnings
  treated as errors.
- **Types**: TypeScript in strict mode with `noUncheckedIndexedAccess`, and no `any`.
- **Unit and component tests**: Vitest with Testing Library, queried by role and label. The logic
  lives in pure functions (the button state machine, the LED strip frames, the shader's frame
  helpers) so it is tested without a DOM or a GPU.
- **End-to-end**: Playwright against the built site under the real base path, on a desktop and
  a phone viewport. Each page must load without console errors and pass axe at WCAG 2.2 AA; the
  main flows are driven with the keyboard.

## Run it

Needs Node 22 or newer.

```
npm ci
npm run dev
```

Vite serves every page at http://localhost:5173. `npm run build` writes the static site to `dist/`.

```
npm run lint && npm run typecheck && npm test
npm run e2e        # after npm run build
```

## Stack

Vite 8 with one entry per page, React 19, TypeScript 7. Plain CSS with custom properties, plus
Tailwind 4 on the playground page only, for shadcn/ui. three.js through React Three Fiber for the
strip bench, raw WebGL2 for the hero.

## License

MIT
