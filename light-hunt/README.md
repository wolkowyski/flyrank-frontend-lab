# Light hunt

Week 3 assignment: build a React app "similar" to the one from the mentor session, using AI as an
assistant, and show the prompts, how the AI helped and what I fixed by hand.

Live: https://wolkowyski.github.io/flyrank-frontend-lab/light-hunt/

## What it is

A small search app over artworks about light, from the open API of the Cleveland Museum of Art.

- **A random wall.** On load the page picks 6 light keywords (lantern, candle, moonlight…), runs
  the searches in parallel, drops duplicates and hangs up to 20 works. A search without an answer in
  10 seconds counts as failed, and the rest hang. "Hang a new wall" does it again.
- **Search.** A labelled field with validation (at least 2 characters, the error sits next to the
  field), plus loading, error and empty states that each say what to do next.
- **Wall labels and Save.** Every work gets a museum label (title in italics, artist, date,
  technique, link to the museum page) and a Save toggle (`aria-pressed`). "Saved (n)" lists them,
  and they survive a reload through `localStorage`, which the open tabs share.
- **The look.** A dark gallery wall where the works hang salon style at their own aspect ratio,
  each under a small brass picture lamp. A saved work's light gets brighter. While the museum answers,
  empty frames hang with their lamps low.

## Why it is "similar"

The mentor built a movie search app ([ishak-dev/Internship-React-Session](https://github.com/ishak-dev/Internship-React-Session)).
The brief asks for the same kind of exercise, not the same topic, so I kept the shape and changed
the pieces:

| Mentor's app                         | Light hunt                                           | Why                                                                                                  |
| ------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Movies                               | Artworks about light                                 | A visual subject that lets the design carry an idea.                                                 |
| OMDb API, needs a key                | Cleveland Museum of Art Open Access, no key, CC0     | Nothing secret ships in a static site, and it costs nothing. CORS is open, tested from GitHub Pages. |
| Firebase Auth + favourites per user  | Saved works in `localStorage`                        | Without a backend there is nothing to protect, so a login would be ceremony. Storage is validated.   |
| 20 random movies from seed words     | 20 random works from light seed words                | Same method: parallel searches, no duplicates by id, shuffled.                                       |
| MVVM: model → `useXViewModel` → view | `model.ts` → `museum.ts` → `useLightHunt.ts` → `App` | Same split, so each prompt had one job and the logic is testable without a DOM.                      |

The Art Institute of Chicago API was the first choice; Cloudflare blocks its requests from the
browser, so I moved to Cleveland.

## Files

- [`model.ts`](model.ts): pure functions. Turns an API item into an `Artwork`, validates the query,
  shuffles, builds the wall, reads and toggles saved works. No React, no fetch, no storage.
- [`museum.ts`](museum.ts): the one place that calls the museum API.
- [`useLightHunt.ts`](useLightHunt.ts): the view model. State, effects and `localStorage`.
- [`App.tsx`](App.tsx) and [`ArtworkCard.tsx`](ArtworkCard.tsx): the view, with no data access.
- Tests next to each file (Vitest + Testing Library) and
  [`e2e/light-hunt.spec.ts`](../e2e/light-hunt.spec.ts) (Playwright + axe, museum mocked).

## How I used the AI

I followed the mentor's method: one small prompt per piece, each with explicit limits ("Do not use
React", "Do not call fetch"), in the order model → service → hook → view → end-to-end. Every prompt
ran in a fresh subagent (Claude Sonnet) with no memory of the others, so the prompt had to carry
everything. I read each diff and ran the checks before writing the next prompt, and committed my
fixes apart from the generated code, so the history shows what the AI wrote and what I changed.

Where it helped: it wrote the boilerplate fast (page wiring, test setup, fixtures), it wrote the
tests first when asked, and it followed the layer limits every time. Where it did not: it followed
my wording even when my wording was the bug, and it never questioned a design choice. The first
seven fixes below came from reading the code, not from a failing check. The eighth came from an AI
review of the finished diff (`/simplify`, four reviewers in parallel), which found a bug that the
prompts, the tests and my own review had all missed.

## The prompts

### 1. Page scaffold

```
Create a new page for this lab at light-hunt/.

Create:

- light-hunt/index.html, with the same head as buttons/index.html, the title "Light hunt · Frontend lab" and its own description meta
- light-hunt/main.tsx, which mounts App and imports ../src/tokens.css and ./light-hunt.css
- light-hunt/App.tsx, with the shared lab bar the other pages use and an h1 "Light hunt"
- light-hunt/light-hunt.css, empty except for a one-line comment

Add the page to the `pages` list in vite.config.ts.

Do not add search, data, state or styles yet.
```

### 2. Model (pure functions)

```
Implement the model for the Light hunt page inside:

light-hunt/model.ts

Write the tests first in light-hunt/model.test.ts.

Create and export:

- type Artwork = { id: number; title: string; artist: string; date: string; technique: string; image: string; width: number; height: number; url: string }
- toArtwork(raw: unknown): Artwork | null
  It turns one item of the Cleveland Museum of Art Open Access API into an Artwork. The item has the fields id, title, creation_date, creators (array of { description }), technique, images.web ({ url, width, height }, where width and height come as strings) and url.
  Return null when id, title or the web image is missing.
- queryError(query: string): string | null
  A readable error when the trimmed query has fewer than MIN_QUERY (2) characters, otherwise null.
- shuffle<T>(items: T[], random = Math.random): T[]
- lightWall(search: (query: string) => Promise<Artwork[]>, random = Math.random): Promise<Artwork[]>
  Picks 6 keywords from LIGHT_SEEDS (lantern, candle, moonlight, sunset, fire, lamp, window, star, dawn, torch, lighthouse, snow), runs the searches in parallel with Promise.all, merges the results, removes duplicates by id, shuffles them and returns WALL_SIZE (20) artworks.
- parseSaved(json: string | null): Artwork[]
  Reads the saved artworks from what was stored in localStorage. Anything stored is untrusted.
- toggleSaved(saved: Artwork[], artwork: Artwork): Artwork[]
  Adds the artwork, or removes it if it is already saved (by id).

Do not use React.
Do not call fetch.
Do not read or write localStorage.
```

### 3. Museum service

```
Implement the museum search request inside:

light-hunt/museum.ts

with tests in light-hunt/museum.test.ts (stub fetch, never hit the network).

Create an exported async function:

searchArtworks(query: string, limit = 20): Promise<Artwork[]>

Requirements:

- use the Cleveland Museum of Art Open Access API: https://openaccess-api.clevelandart.org/api/artworks/
- send q, has_image=1, limit, and fields=id,title,creation_date,creators,technique,images,url
- encode the search query
- turn each item of the response's `data` array into an Artwork with toArtwork from ./model and drop the ones that return null
- throw a readable error when the HTTP request fails
- throw a readable error when the response has no `data` array

Do not use React hooks.
Do not use useEffect.
Do not manage loading, error, or component state.
```

### 4. View model hook

```
Implement a custom hook inside:

light-hunt/useLightHunt.ts

with tests in light-hunt/useLightHunt.test.ts (renderHook; mock ./museum so nothing hits the network).

Create and export:

useLightHunt()

Manage these values with useState:

- query
- artworks, what the wall shows
- shown: "picks" for a random wall, or the query of the last search
- loading
- error
- view: "wall" or "saved"
- saved, the saved artworks

Create these functions:

- hangWall(): loads a new random wall with lightWall(searchArtworks) from ./model and ./museum
- search(): validates the query with queryError, then calls searchArtworks with the trimmed query and shows the wall view
- toggleSave(artwork)

Requirements:

- hang a wall when the page opens (useEffect)
- read the saved artworks from localStorage, key "light-hunt:saved", with parseSaved, and write them back on every change
- a blocked localStorage must not break the page
- store readable errors
- return all state and actions the view needs

Do not render JSX.
Do not call fetch directly.
```

### 5. Interface and design

```
Implement the Light hunt interface.

Create light-hunt/ArtworkCard.tsx, a presentational component:

- receive one Artwork, whether it is saved, and onToggleSave
- render the image with its width and height (so the page does not jump), lazy loading, and alt text from the title and artist
- render a wall label: the title (italic, the way museums print titles), artist, date, technique, and a link to the artwork's page at the museum
- render a Save toggle button with aria-pressed whose accessible name includes the title

Update light-hunt/App.tsx to use useLightHunt:

- the intro: h1 "Light hunt" and one short paragraph saying what the page is
- a search form: a labelled input "Search the collection" and a "Search" button, submitted with onSubmit; fieldError shows next to the field, linked with aria-invalid and aria-describedby
- a view switch with two buttons, "Wall" and "Saved (n)", using aria-pressed
- a "Hang a new wall" button
- a heading that says what is on screen: "Light picks" for the random wall, "Results for “query”" after a search, or "Saved"
- loading, error (role="alert") and empty states, each one telling the visitor what to do next
- the works, rendered with ArtworkCard and .map()
- a credit line: images and data from the Cleveland Museum of Art Open Access, CC0

Write light-hunt/light-hunt.css with this design:

- the intro and the controls use the lab's paper and ink tokens from src/tokens.css
- the memorable thing: the wall is a dark gallery wall (#1d2622), full width, where the works hang salon-style in CSS columns at their own aspect ratio; no cards, no rounded corners, no shadows
- above each work, a soft warm pool of light like a picture lamp (a radial gradient of #f3c46b at low opacity); a saved work's light is brighter
- the label under each work in the paper color, small, title in italic; secondary text must still pass AA contrast on the wall
- visible keyboard focus on the dark wall too (a light focus ring there)
- no motion except a short opacity change of the light pool when a work is saved, turned off under prefers-reduced-motion
- at phone width: one column, 16px side gutters, no horizontal scroll

Write light-hunt/App.test.tsx: component tests that query by role and label, with ./museum mocked.

Do not add dependencies.
Do not call fetch.
Do not import ./museum in the components.
```

### 6. End-to-end tests

```
Add end-to-end tests for the Light hunt page in:

e2e/light-hunt.spec.ts

Requirements:

- never hit the museum: route https://openaccess-api.clevelandart.org/** to a fixture (e2e/fixtures/cma-search.json, a few items shaped like the real API) and the images on https://openaccess-cdn.clevelandart.org/** to a small local image
- the main flow: the wall hangs, a search for "lantern" shows "Results for “lantern”", save a work, reload the page, and the work is still there under "Saved (1)"
- a query that is too short shows the field error, linked to the field
- a failed request shows the alert
- no console errors, and no axe violations at WCAG 2.2 AA with the wall loaded (same tags as e2e/pages.spec.ts)

Query by role and label, never by test id or CSS class.
```

## What I fixed by hand

Every fix is its own commit, right after the prompt it corrects.

| #   | After prompt | Commit    | Fix                                                                                                           |
| --- | ------------ | --------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | 2            | `563da5a` | `Promise.all` → `Promise.allSettled`: one failed keyword no longer empties the wall.                          |
| 2   | 2            | `161244e` | Two validators that disagreed became one, `isArtwork`, for the API and for `localStorage`.                    |
| 3   | 3            | `3a851e6` | "Failed to fetch" and an HTML answer (a bot check) now give readable errors.                                  |
| 4   | 4            | `380cc7b` | The `"picks"` sentinel collided with a search for the word "picks"; it is `null` now.                         |
| 5   | 4            | `8380d01` | The field error is apart from the network error, so only the field gets `aria-invalid`.                       |
| 6   | 5            | `48cc4a7` | Seen in Chrome: wall aligned with the page column, a lamp as the light's source, error shown once, ✓ on save. |
| 7   | 6            | `bfe01ce` | `watchErrors` was copied from another spec word for word; moved to `e2e/watchErrors.ts`.                      |
| 8   | review       | `cd6c157` | `seeds.map(search)` passed the array index as the result limit; every seed now asks for `SEED_LIMIT` (8).     |

Prompt 1 also needed two small fixes before its own commit (`396f997`): the description meta was
a placeholder and the lab bar had no week.

### Fix 1: the AI did what I said, and what I said was wrong

Prompt 2 told the model to run the six searches "in parallel with Promise.all". It did exactly
that, and its tests passed. Reading the code, I saw what `Promise.all` means here: if one of six
keywords times out, the whole wall rejects and the visitor sees an error, even though five
searches came back with works. The model never pointed this out, because the prompt had already
decided it.

The fix uses `Promise.allSettled`: hang whatever the successful searches found, and throw only
when nothing came back at all. Two new tests cover it: one search fails and the other five still
hang, and every search fails and the wall rejects with the first error. The lesson goes back into the prompts: say what must happen when a part fails, not which API to call.

### Fix 4: a sentinel that a visitor could type

Prompt 4 asked for `shown: "picks"` for the random wall, or the last query. The model typed it as
`"picks" | string`, which TypeScript collapses to plain `string`, so the compiler could not tell
the two cases apart. A search for the word "picks" was then labelled "Light picks", as if it were
the random wall. Nothing failed, because no test searched for "picks".

The fix makes the random wall `null`: `shown: string | null`. Now the type says there are two
cases, and the heading checks `shown === null`. Both the bug and the bad type came from my
prompt; the model copied them faithfully.

### Fix 8: a bug that only a second look found

`lightWall` received `search(query)` and called `seeds.map(search)`. Then prompt 3 gave
`searchArtworks` a second parameter, `limit = 20`. Passed straight to `map`, it received the array
index as its limit: the first keyword asked for `limit=0`, the next ones for 1 to 5. The museum
reads `limit=0` as no limit (29 works for "lantern"), so the wall still filled, but almost all of
it came from one keyword. Every test and every look in Chrome passed. Each piece was right on its own; the bug lived in how two prompts fit together,
which no single prompt could see.

The AI review of the whole diff flagged it. I wrote a failing test first (every seed must ask for
the same limit), then made the call explicit: `seeds.map((seed) => search(seed, SEED_LIMIT))`,
with 8 per keyword, enough to fill 20 after duplicates drop out instead of downloading 6 × 20.

### Kept on purpose

The hook has one `oxlint-disable-next-line react/set-state-in-effect`. I removed it to check: the
rule fires, but `load()` only sets state after its `await`, so there is no synchronous update in
the effect. The comment in the code says so.

## Run it

```
npm ci
npm run dev        # http://localhost:5173/light-hunt/
npm test           # model, service, hook and component tests
npm run e2e        # Playwright with the museum mocked
```

Images and data: [Cleveland Museum of Art Open Access](https://openaccess-api.clevelandart.org/), CC0.
