# CLAUDE.md

Guidance for AI coding assistants working in this repository.

## What this repo is

A multi-page Vite site with one page per FlyRank Front-end AI Engineering assignment, plus an
index page that links them. Each page is self-contained: its own `index.html`, entry file and
README with the assignment's notes.

```
index.html            hub page
buttons/              Buttons with a Brain (state + motion)
hero/                 Signature Hero (WebGL2 fragment shader)
strip-bench/          3D experience (React Three Fiber)
playground/           accessible components built by hand, compared with shadcn/ui
light-hunt/           React app built with AI from small prompts (museum search)
docs/                 notes of weeks 1 and 2, and the README's images
light-designer/       the track's AI app: Next.js on Vercel, its own package.json
src/                  what the pages share: tokens, frame, theme, and the index (pieces.ts, Hub.tsx)
e2e/                  Playwright tests against the built site
```

## Stack

- Vite 8, React 19, TypeScript in strict mode
- Plain CSS with custom properties for every page except `playground/`, which also loads
  Tailwind 4 because shadcn/ui needs it
- three.js through React Three Fiber for `strip-bench/`; raw WebGL2 for `hero/`
- Vitest + React Testing Library for unit and component tests, Playwright + axe for end-to-end
- oxlint for linting; GitHub Actions runs lint, typecheck, tests, build and deploys to GitHub Pages
- `light-designer/` is the exception: Next.js 16 (App Router, Cache Components) and Tailwind 4 on
  the shared tokens, deployed by Vercel (Root Directory `light-designer`, a preview per push). Its
  unit tests run with the root Vitest; its e2e with `npx playwright test -c light-designer` after
  `npm run build` inside it. Read `light-designer/AGENTS.md` before writing Next.js code.

## Commands

```
npm ci
npm run dev          # all pages at http://localhost:5173
npm run lint
npm run typecheck
npm test             # Vitest
npm run build        # outputs dist/
npm run e2e          # Playwright against `vite preview`
```

## Conventions

- Commits follow Conventional Commits, in English (`feat(buttons): ...`, `fix: ...`). The first ones
  are in Spanish and stay as they are.
- Code, identifiers and comments in English. UI copy in English, sentence case.
- No `any`. Props get explicit types. Prefer pure functions for logic so it can be unit tested
  without a DOM (state machines, color math, frame builders).
- Accessibility is part of done: visible focus, keyboard paths, `prefers-reduced-motion`
  respected (reduce motion, never remove feedback), contrast checked against the tokens.
- Each page has one style sheet, and it imports `src/lab.css` first (fonts, tokens, frame). Importing
  the tokens from the script put them after the page's own rules in the built site, and they won every tie.
- The palette is the one of the portfolio (wolkowyski.github.io), in light and dark. Text, lines and small
  marks use the tokens that follow the theme (`--violet`, `--success`, `--danger`); the `--node-*` and
  `*-fill` ones are backgrounds for white text and never change.
- `src/pieces.ts` is the one place that describes the pieces: the index, the strip in every bar and the
  "About this piece" notes read from it. `src/labPages.tsx` writes the shared head and the index into the
  HTML; the React pages use `LabPage` from `src/Frame.tsx`.
- Animate `transform` and `opacity` only, unless a comment explains why not.
- Query tests by role and label, never by test id or CSS class.
- Do not add dependencies without saying why in the commit body.
- Never add AI attribution (co-author lines, "generated with" notes) to commits or files.

## Working rules

- Never delete a branch, local or remote, without the owner's explicit OK.
- No force push, merge, deploy or other irreversible external operation without asking first.
- Prefer small, verifiable changes that stay inside the assignment's brief.
- Do not explore or modify files the task does not need.

## Rules learned in FE-04

Each one comes from a mistake in [`docs/fe-04/WORKFLOW.md`](docs/fe-04/WORKFLOW.md).

- File names in one folder must differ by more than letter case (`scenes.ts` next to
  `Scenes.tsx` resolves to the same module on Windows and macOS). Rename instead of importing
  with an extension or turning on `allowImportingTsExtensions`.
- Validate against the constants the code already exports (`SPEED_MAX`, `BRIGHTNESS_MAX`,
  `MODES`), never a literal copy of their value. Anything read from `localStorage` is untrusted:
  check it field by field and drop what fails, without throwing.
- No silent no-ops in forms: every rejected input shows a message next to its field, linked with
  `aria-invalid` and `aria-describedby`. Names people type compare ignoring case and accents,
  and a duplicate is an error, never a silent overwrite.
- A feature that persists between visits gets a Playwright test that reloads the page.
