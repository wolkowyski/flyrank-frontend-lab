# Light designer

The AI app of my FlyRank Front-end track: you describe a mood and it answers with a light for the
LED strip behind my monitor. Every screen from the [spec](SPEC.md) has a route (FE-05), the
designer screen is a streaming chat (FE-06), its answers come with a scene built by a
server-side tool (FE-07), and every way it can fail has a designed state (FE-08).

Live: https://light-designer-rouge.vercel.app/ · Health: https://light-designer-rouge.vercel.app/health

## The streaming chat (FE-06)

- **Route handler:** [`src/app/api/chat/route.ts`](src/app/api/chat/route.ts). Validates the
  conversation, calls `streamText` and returns the AI SDK's UI message stream (server-sent events).
- **Chat component:** [`src/components/chat/Chat.tsx`](src/components/chat/Chat.tsx), with
  `useChat` from `@ai-sdk/react`.
- **Model config, one module:** [`src/lib/ai/config.ts`](src/lib/ai/config.ts). Model, system
  prompt, provider options and stream pacing.

What it does:

- Answers stream word by word. Groq is fast enough to send a short answer in a few dozen
  milliseconds, so `smoothStream` re-times the same deltas to one word every 30 ms.
- A thinking indicator shows until the first word, then cross-fades into the text in the same
  spot, so nothing flickers or jumps.
- Stop works mid-answer: the partial answer stays, the input stays usable, and the next message
  works. Stop also aborts the call to the model on the server (`abortSignal: req.signal`).
- Every turn is sent back with the next message, so the model keeps the context.
- Auto-scroll follows new text only while you are at the bottom. Scrolling up, even a little,
  releases it; a "Jump to latest" button brings you back.
- Enter sends, Shift+Enter adds a line. The layout works at 375 px.
- If the model fails (rate limit, provider error, rejected key), the chat shows an error with
  Retry. The text is a safe sentence chosen on the server, and the real error goes to the server
  log.

## Tool results (FE-07)

The model does not describe the light in words only: it calls a tool on the server, and the chat
draws the call as a component through its whole lifecycle.

- **Tool definition:** [`src/lib/ai/tools.ts`](src/lib/ai/tools.ts). Zod schema, `execute`, and the
  typed `DesignerMessage` the client uses.
- **Its rendering:** [`src/components/chat/ToolPart.tsx`](src/components/chat/ToolPart.tsx).
- **Wiring:** `tools` and `stopWhen: isStepCount(2)` in the route, so after the tool answers the
  model writes a sentence about the result.

### Tool contract: `designScene`

Input (Zod, sent to the model as JSON Schema; every field has a `.describe()`):

| Field         | Type                                                                      | Notes                           |
| ------------- | ------------------------------------------------------------------------- | ------------------------------- |
| `name`        | string, 1 to 40 characters, trimmed                                       | Shown as the card's title       |
| `mode`        | `direct`, `breathing`, `flashing`, `jump7`, `jumpRgb`, `crossFade`, `off` | Taken from the driver's `MODES` |
| `color`       | `#rrggbb`, either case                                                    | Main color                      |
| `secondColor` | `#rrggbb`, optional                                                       | Only used by `crossFade`        |
| `speed`       | integer, 0 to `SPEED_MAX` (100)                                           | Effect speed                    |
| `brightness`  | integer, 0 to `BRIGHTNESS_MAX` (100)                                      | Percent                         |

Output (`Scene`):

```ts
{
  name: string;
  settings: StripSettings; // mode, color and secondColor as [r, g, b], randomColors: false, speed, brightness
  frames: {
    label: string;
    hex: string;
  }
  []; // the BLEDOM frames the driver would send, e.g. "7E 04 04 F0 00 01 FF 00 EF"
}
```

Settings and frames come from [`strip-bench/bledom.ts`](../strip-bench/bledom.ts), the lab's port of
my OpenRGB driver for this strip, so the card shows the exact bytes the real strip would get.

Errors: a cross fade needs two colors. An input that passes the schema without `secondColor`
makes `execute` throw a `SceneError` with a sentence written for the person. The route passes
only those designed sentences to the browser; any other failure shows a generic message, and the
real error goes to the server log. If the model sends input that breaks the schema, Groq rejects
the call and the chat shows its usual error with Retry.

### The four states

Each state answers a different question. The strip stays in the same place, and only the details
fade in (200 ms, none with reduced motion), so a state change never jumps.

| Part state         | What it shows                                                               |
| ------------------ | --------------------------------------------------------------------------- |
| `input-streaming`  | "Designing a scene", the strip unlit, the name as the model writes it       |
| `input-available`  | "Building the frames", the strip in the requested color, the input as chips |
| `output-available` | The scene card: animated preview, settings, protocol frames, Apply to strip |
| `output-error`     | A red-edged card with the designed message as an alert, and what was asked  |

The SDK's other tool states (`approval-requested`, `approval-responded`, `output-denied`) get a
plain card too, so the switch over `part.state` is exhaustive against `ai@7`'s own types. The app
does not ask for approval: **Apply to strip** only changes the preview on this page, so it is one
explicit button.

### Try it

- Any mood ("something calm that breathes") gives a scene card. **Apply to strip** lights the
  Preview below the chat.
- In demo mode, the word **broken** makes the demo send a cross fade with one color, so the tool
  fails on purpose and the error state shows. Demo mode also holds "Building the frames" for 600
  ms; the real tool takes about a millisecond.

## Failures, empty states and edge cases (FE-08)

Each failure of the main flow, how to cause it, what the screen does and the test that covers it.
The e2e tests are in [`e2e/failures.spec.ts`](e2e/failures.spec.ts) and run on every commit.

| Case                       | How to cause it                                     | What the screen does                                                               | Covered by                                  |
| -------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------- |
| No network before sending  | DevTools → Network → Offline, then send             | A calm error banner, the message it will retry, **Retry message**                  | e2e (`setOffline`)                          |
| Cut mid-stream             | `?sabotage=midstream`, or go offline mid-answer     | The partial answer stays; Retry replaces it with a whole one                       | e2e, unit (`cutMidstream`, `requireFinish`) |
| Rate limit                 | `?sabotage=429`                                     | "The model is getting too many requests…", Retry                                   | e2e, unit (`chatErrorText`)                 |
| Malformed JSON from a tool | `?sabotage=badjson`                                 | The scene card's error state with a designed sentence; the chat goes on            | e2e, unit (`unreadableToolModel`)           |
| Tool refuses the input     | `broken` in demo mode (FE-07)                       | The scene card's error state                                                       | e2e (FE-07)                                 |
| Provider errors            | Groq answers 429, 401/403 or 5xx                    | A sentence per case, never the provider's message                                  | unit (`chatErrorMessage`)                   |
| Invalid request            | A request without a conversation, or a bad sabotage | HTTP 400 with a sentence for each; the chat shows it                               | e2e                                         |
| Empty input                | Nothing or only spaces in the box                   | Send stays disabled; Enter does nothing                                            | existing behavior                           |
| No results                 | A message with nothing to do with light             | The model (or demo mode) says what it can do and suggests what to ask              | unit (demo fallback)                        |
| First run                  | Open the designer                                   | "Start with a mood." and four ideas that fill the box                              | e2e                                         |
| Slow response              | DevTools → Network → Slow 4G                        | "Thinking…" until the first word; Stop works the whole time                        | e2e (FE-06)                                 |
| A screen throws            | Any render error in a route                         | [`error.tsx`](src/app/error.tsx): "This screen did not load", Try again, link home | unit (`error.test.tsx`)                     |
| Unknown address            | `/anything`                                         | The not-found screen (FE-05)                                                       | e2e                                         |

### Sabotage on the live URL

`?sabotage=midstream`, `?sabotage=429` or `?sabotage=badjson` on the designer's URL makes the next
**new** message fail in that way; its retry goes without the value, so the recovery shows too.
The page reads the value when you send and passes it to `/api/chat` in the request body (the
route never sees the page's URL). The route accepts only those three values (anything else is a
400 that names them) and answers a sabotaged request without calling Groq: no quota is spent, and
a request without the value takes the normal path.

- **midstream:** the demo engine starts the answer, and after eight words the route errors the
  stream of UI message chunks. That aborts the HTTP response without its last chunk (`curl` exits
  with 18, partial transfer), so the browser sees a dropped connection, not an answer that ended.
  It errors before the answer's `finish` too: in the AI SDK, a stream that closes cleanly without
  `finish` reads as a finished answer, with no error
  ([`src/lib/ai/sabotage.ts`](src/lib/ai/sabotage.ts)). WebKit reports this cut that way: its
  `fetch` ends the body as a clean close where Chrome rejects it with a network error. So the
  chat's transport errors any stream that closes before `finish` (or an `error` chunk), unless the
  person pressed Stop ([`src/lib/ai/transport.ts`](src/lib/ai/transport.ts)); an e2e test replays
  that clean close in every browser.
- **429:** a real `429 Too Many Requests` with `Retry-After`, before any model is called. Its body
  is the sentence in plain text: the chat transport passes a failed response's body on as the
  error message, so the chat shows it as is.
- **badjson:** a stand-in model sends the scene tool a JSON object cut in half. The AI SDK's own
  parser rejects it (`InvalidToolInputError`), and the tool part ends in its error state.

### Retry

**Retry message** sends the last message again with `regenerate()`: the message is not added
twice, and a partial answer is replaced. A double click starts one request: a ref is set on the
first click, before React re-renders, and the button is disabled while a request runs. The
mid-stream e2e test double-clicks it and counts the requests.

### Layout shift and Safari

An e2e test sums the layout shifts from the first paint to the end of an answer with its scene
card (Chromium's Layout Instability API) and fails at 0.1, the threshold of a "good" CLS. It
measured 0.006 before two fixes and 0 after: the assistant's bubble has a fixed width, so it no
longer widens word by word, and the model notice has the same box while it loads.

The chat already uses `dvh` units, `overscroll-behavior: contain` on the log and a 17 px text box
(iOS zooms into inputs under 16 px). The e2e suite runs in Chromium at 375 and 1280 px. It was
also run once in Playwright WebKit (iPhone emulation at 375 px and desktop at 1280 px), outside
the repo's config: every test passed. The CLS one was left out, because WebKit has no
Layout Instability API, so a 0 there measures nothing. That run needed the tests to wait for
hydration before typing, since WebKit on Windows hydrates later than Chrome. WebKit in Playwright
shares Safari's engine, but it is not mobile Safari: it has no on-screen keyboard resizing the
viewport, no rubber-band scrolling and no browser toolbars, so those cases need a real iPhone.

## Tests (FE-09)

Component tests use Vitest and React Testing Library. They query by role, label and visible text, never by
test id or CSS class.

| What                   | File                                                         | Covers                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The chat               | [`Chat.test.tsx`](src/components/chat/Chat.test.tsx)         | Pending, streaming, Stop, a scene inside the answer, a refused request with Retry, no network, a cut answer with Retry; the message form (blank messages, ideas, trimming) |
| The message renderer   | [`Message.test.tsx`](src/components/chat/Message.test.tsx)   | Who said each turn, tool calls above the text, the thinking indicator, `text` / `tool-designScene` / `step-start` parts                                                    |
| The tool result        | [`ToolPart.test.tsx`](src/components/chat/ToolPart.test.tsx) | Every state of `designScene`, the scene card, Apply, designed and generic errors                                                                                           |
| A validated form       | [`ScenePanel.test.tsx`](../strip-bench/ScenePanel.test.tsx)  | The strip bench's scene name: blank, too long, duplicate, full, error cleared on edit                                                                                      |
| The primary flow (e2e) | [`chat.spec.ts`](e2e/chat.spec.ts)                           | A scene goes through every tool state into a card, and Apply lights the preview                                                                                            |

The AI route is never called from a component test: `fetch` is mocked, and each request gets an answer stream the
test writes chunk by chunk, so every state between Send and the finished answer can be checked. The e2e suite runs in
demo mode or replaces the route with `page.route`. CI runs everything on every push, and a ruleset on `main` requires
a pull request with the check "Lint, types, tests, build, e2e" passing before a merge.

## Which model answers

| Situation                                     | Engine                                       |
| --------------------------------------------- | -------------------------------------------- |
| `GROQ_API_KEY` set                            | `openai/gpt-oss-20b` on Groq's free tier     |
| No key (fresh clone, CI), or `CHAT_MODE=demo` | Demo mode: fixed rules on the server, not AI |

Demo mode plugs into `streamText` as a model (the AI SDK's `MockLanguageModelV4`). It goes through
the same route, stream protocol and stop button as Groq, and the screen labels it "not AI". A Groq
failure never falls back to demo mode: it shows as an error.

The key is read only on the server, by `@ai-sdk/groq`. No client component imports the model
config, and the client bundle does not contain the key or its name.

## Environment variables

All read in [`src/lib/env.ts`](src/lib/env.ts) and listed in [`.env.example`](.env.example).

| Variable       | Secret | Required | What it does                                      |
| -------------- | ------ | -------- | ------------------------------------------------- |
| `GROQ_API_KEY` | yes    | no       | Groq key; without it the chat runs in demo mode   |
| `CHAT_MODE`    | no     | no       | `demo` forces demo mode (the e2e suite sets it)   |
| `STATUS_REPO`  | no     | no       | Repository whose CI the health page shows         |
| `VERCEL_*`     | no     | no       | Set by Vercel: deployment type, commit and branch |

## Also here (FE-05)

- **Routes and layout.** `/` (designer), `/scenes`, `/scenes/[id]`, `/settings`, `/health`,
  `/api/health` and `/api/chat`. One root layout with the lab's bar and a nav that marks the
  current screen. Each remaining placeholder says which assignment fills it in.
- **Server Components by default.** Client components only where the browser is needed: the nav
  (current path), and the chat with the strip preview (`Designer`, which shares the applied scene
  between them).
- **Tailwind 4 on the lab's tokens.** `globals.css` imports `../src/tokens.css` into Tailwind's
  base layer and maps the palette to `@theme`.
- **Health page with fetched data.** The deployment and commit Vercel built, this lab's last CI
  run on `main` from the GitHub API (cached for minutes), and which chat model answers.

## Deploys

Vercel builds this folder (Root Directory `light-designer`). A push to `main` deploys to
production; a push to any other branch, or a pull request, gets its own preview URL.
`GROQ_API_KEY` is set for Production and Preview in the Vercel project.

## Run it

```
cd light-designer
npm ci
cp .env.example .env.local            # optional: add a Groq key, or leave it empty for demo mode
npm run dev                           # http://localhost:3000
npm run build                         # also checks the types
cd .. && npx playwright test -c light-designer   # every screen and the chat, 375 and 1280 px, axe
```

Unit and component tests (`src/**/*.test.{ts,tsx}`) run with the lab's `npm test`. The e2e suite runs in demo mode,
so it never calls Groq.
