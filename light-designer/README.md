# Light designer

The AI app of my FlyRank Front-end track. This is its skeleton (FE-05): every screen from the
[spec](SPEC.md) has a route, and the app is live on Vercel from the first commit.

Live: https://light-designer-rouge.vercel.app/ · Health: https://light-designer-rouge.vercel.app/health

## What is here

- **Routes and layout.** `/` (designer), `/scenes`, `/scenes/[id]`, `/settings`, `/health`, and
  `/api/health`. One root layout with the lab's bar and a nav that marks the current screen.
  Each placeholder says which assignment fills it in.
- **Server Components by default.** Only two client components: the nav (it needs the current
  path) and the browser-model check (only the browser knows if Gemini Nano is there).
- **Tailwind 4 on the lab's tokens.** `globals.css` imports `../src/tokens.css` into Tailwind's
  base layer and maps the palette to `@theme`, so this app and the GitHub Pages pieces share one
  set of colors and type sizes.
- **Health page with fetched data.** The deployment and commit Vercel built, the last run of this
  lab's CI on `main` from the GitHub API (cached for minutes: 60 unauthenticated requests an hour),
  and whether this browser has a built-in model.
- **Environment variables.** All read in [`src/lib/env.ts`](src/lib/env.ts) and listed in
  [`.env.example`](.env.example). None is a secret and none is required.

## Deploys

Vercel builds this folder (Root Directory `light-designer`). A push to `main` deploys to
production; a push to any other branch, or a pull request, gets its own preview URL, posted on the
pull request by Vercel's bot.

## Run it

```
cd light-designer
npm ci
npm run dev                          # http://localhost:3000
npm run build                        # also checks the types
cd .. && npx playwright test -c light-designer   # every screen at 375 and 1280 px, with axe
```

Unit tests (`src/lib/*.test.ts`) run with the lab's `npm test`.
