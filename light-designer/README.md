# Light designer

You describe a mood ("warm light to read by", "something calm that breathes") and an AI designer
answers, word by word, with a light for the LED strip behind my monitor: a scene card with the color,
effect, speed and brightness, the exact BLEDOM protocol frames the strip would receive, and an
**Apply to strip** button that lights the on-screen preview. It is the AI app of my FlyRank Front-end
AI Engineering track, built one assignment at a time from FE-05 to FE-11.

**Live:** https://light-designer-rouge.vercel.app · **Health:** https://light-designer-rouge.vercel.app/health
(deployment, commit, last CI run and which model answers)

| Desktop (1280 px)                                                                             | Phone (375 px)                                              |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![A scene designed by the model and applied to the preview](screenshots/designer-desktop.png) | ![The same flow on a phone](screenshots/designer-phone.png) |

![The health page: deployment, commit, CI and model](screenshots/health-desktop.png)

## Run it

Needs Node 22 or newer and npm. No account or key is required: without a Groq key the chat runs in a
labeled demo mode that goes through the same route, stream and tool as the real model.

```
git clone https://github.com/wolkowyski/flyrank-frontend-lab.git
cd flyrank-frontend-lab/light-designer
npm ci
cp .env.example .env.local   # optional: paste a free Groq key into GROQ_API_KEY
npm run dev                  # http://localhost:3000
```

With a key from [console.groq.com](https://console.groq.com/keys) (free tier, no card), the screen
says "Answering: gpt-oss-20b on Groq"; without one it says "Demo mode: answers come from fixed rules,
not AI."

Checks, from the lab root (the unit tests and the e2e config live in the lab's toolchain):

```
cd ..                                      # flyrank-frontend-lab
npm ci
npm test                                   # Vitest: the lab's and this app's unit and component tests
npm run build --prefix light-designer      # production build, also checks the types
npx playwright install chromium firefox webkit
npx playwright test -c light-designer      # e2e on the production build, demo mode, with axe
```

## Environment variables

All read in [`src/lib/env.ts`](src/lib/env.ts) and listed in [`.env.example`](.env.example). None is
required.

| Variable       | Secret | Where                    | What it does                                                    |
| -------------- | ------ | ------------------------ | --------------------------------------------------------------- |
| `GROQ_API_KEY` | yes    | `.env.local`, Vercel     | Groq key, read only on the server. Without it: demo mode        |
| `CHAT_MODE`    | no     | `.env.local`, Playwright | `demo` forces demo mode even with a key (the e2e suite sets it) |
| `STATUS_REPO`  | no     | `.env.local`, Vercel     | `owner/name` of the repository whose CI the health page shows   |
| `VERCEL_*`     | no     | set by Vercel            | Deployment type, commit and branch shown on the health page     |

In Vercel, `GROQ_API_KEY` is set for Production and Preview. The client bundle never contains the key
or its name: no client component imports the model config.

## Architecture

```
Browser                                    Vercel (Node function)                     Groq
───────                                    ──────────────────────                     ────
Chat.tsx  ── useChat ──POST /api/chat──▶   route.ts
(Send/Stop, Retry,       whole              1. rate limit + caps  (lib/ai/limits.ts)
 auto-scroll, a11y)      conversation       2. validate messages + tool parts (zod)
                                            3. streamText ── model ─────────────────▶ gpt-oss-20b
ToolPart.tsx  ◀── SSE: UI message chunks ── 4. designScene runs on the server         (or demo model)
(scene card, 4 states)                         (frames from ../strip-bench/bledom.ts)
                                            5. errors → one safe sentence (errors.ts)
        │
        └─ Apply ─▶ Designer.tsx ─▶ Strip.tsx (the on-screen preview)
```

| Piece        | File                                                     | Role                                                                                             |
| ------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Chat route   | [`src/app/api/chat/route.ts`](src/app/api/chat/route.ts) | Limits, validation, `streamText`, the UI message stream, `maxDuration`                           |
| Model config | [`src/lib/ai/config.ts`](src/lib/ai/config.ts)           | One module: model, system prompt, provider options, stream pacing, tools, steps                  |
| The tool     | [`src/lib/ai/tools.ts`](src/lib/ai/tools.ts)             | `designScene`: zod input schema, `execute`, the typed `DesignerMessage`                          |
| Demo engine  | [`src/lib/ai/demo.ts`](src/lib/ai/demo.ts)               | A deterministic model behind the same `streamText` call, labeled "not AI"                        |
| Limits       | [`src/lib/ai/limits.ts`](src/lib/ai/limits.ts)           | Caps and the per-address rate limit (FE-11)                                                      |
| Errors       | [`src/lib/ai/errors.ts`](src/lib/ai/errors.ts)           | Every sentence the route can send; provider errors mapped by status                              |
| Transport    | [`src/lib/ai/transport.ts`](src/lib/ai/transport.ts)     | Treats a stream that ends without its finish chunk as a cut, not an answer                       |
| Chat UI      | [`src/components/chat/`](src/components/chat/)           | `Chat`, `Message`, `ToolPart`, `useAutoScroll`                                                   |
| Saved scenes | [`src/lib/savedScenes.ts`](src/lib/savedScenes.ts)       | The list in `localStorage`, shared by every screen, on the strip bench's rules                   |
| Screens      | [`src/app/`](src/app/)                                   | `/` designer, `/scenes`, `/scenes/[id]`, `/settings`, `/health`, `/api/health`, not-found, error |

Next.js 16 App Router with Cache Components (Partial Prerendering): every page ships a static shell
and only the dynamic parts stream. Server Components by default; client components only where the
browser is needed (the nav, the theme button, the chat and the strip preview). Tailwind 4 on the lab's shared
tokens, light and dark.

## Production hygiene (FE-11)

What a stranger with the URL can make the server's Groq key do, checked in
[`limits.ts`](src/lib/ai/limits.ts) before anything reaches the model:

| Limit                 | Value                   | Answer when exceeded                        |
| --------------------- | ----------------------- | ------------------------------------------- |
| Requests per address  | 10 per minute           | 429 with `Retry-After` and a sentence       |
| Request body          | 64,000 characters       | 413                                         |
| Messages in one chat  | 40 (20 turns)           | 413 "This conversation is too long…"        |
| One message           | 500 characters          | The box stops typing; the route answers 413 |
| Model output per step | 1,024 tokens            | The answer ends there                       |
| Steps per turn        | 2 (tool call, sentence) | —                                           |
| Function duration     | `maxDuration = 30` s    | Vercel ends the stream                      |

Also: the key never leaves the server, a `system` message from the browser is refused (it would turn
the route into an open proxy), so is a `file` part (the server would download whatever address it
names before calling the model), earlier tool calls in the history are validated
against the tool's schema, and Stop aborts the call to Groq (`abortSignal`).

Why these and not more: the key is on Groq's free tier with no billing, so nobody can run up a bill;
the real risk is one script using up the free quota and leaving the chat answering 429 to everyone.
The rate limit lives in the function instance's memory. Vercel reuses instances, so it stops a loop
from one address, but it is not a global quota (a new instance starts empty) and Groq's own limits stay
the hard ceiling. A shared counter would need a store such as Redis; I left that out because the
quota cannot cost money. Demo mode skips the rate limit (it costs nothing, and the e2e suite sends
many messages from one address); the caps apply in every mode.

A normal answer takes a few seconds, so 30 s ends a stuck stream long before Vercel's 300 s default
on Hobby.

## Cross-browser pass (FE-11)

The e2e suite runs on every push in five Playwright projects: Chrome at 375 and 1280 px, Firefox,
Desktop Safari (WebKit) and an iPhone 13 profile (WebKit with its viewport, touch and user agent).

What the pass found and fixed:

- **A double-tapped Retry cancelled itself on a 390 px phone.** Retry's banner closes, the form moves
  up, and Send/Stop lands under the finger, so the second tap pressed Stop. Stop now ignores the second
  click of a double click (`event.detail > 1`); a single click or the keyboard still stops at once.
- **WebKit hydrates later than Chrome.** Text typed before React takes over never reached the chat's
  state. The e2e helper now waits until Send is available; for people it was already a documented
  limit (FE-08): the next key press enables Send.

Not covered: real Safari on a Mac and on an iPhone. WebKit in Playwright shares Safari's engine but
not its on-screen keyboard, toolbars or scroll bounce. The layout-shift test runs only in Chromium,
the one engine that reports layout-shift entries.

## Decisions

- **Groq's free tier with `openai/gpt-oss-20b`.** Zero cost was a rule of the track. It is free with no
  card, fast to the first token and supports tool calling. Chrome's built-in Gemini Nano was the
  first idea, but it only runs in some desktop Chromes and offered no server-side tools.
- **A demo engine behind the same `streamText` call**, not a fake UI. A reviewer without a key, CI
  and the e2e suite exercise the real route, stream protocol, tool and Stop. It is labeled "not AI" on
  screen, and a Groq error never falls back to it: an error shows as an error.
- **The tool runs on the server and the UI renders its typed parts.** The model only proposes
  arguments; zod validates them, and the scene card shows all four states (input streaming, running,
  ready, error). Applying to the strip needs a click.
- **`smoothStream` re-times Groq's output to a word every 30 ms.** Groq delivers a short answer in a
  few dozen milliseconds, which reads as a jump, not a stream, and leaves Stop nothing to stop.
- **Errors are sentences chosen on the server.** The provider's raw message can carry request details,
  so the browser gets one of a fixed set and the server log keeps the cause.
- **Accessibility decisions from the audit** ([`AUDIT.md`](AUDIT.md)): one Send/Stop button with
  `aria-disabled` so focus never drops; the log is not live, and a polite `<output>` announces each
  answer once; `htmlLimitedBots` disabled to fix a hydration error only bots saw.
- **Vercel Hobby for this app, GitHub Pages for the rest of the lab.** The chat needs a server route
  and previews per push; the earlier static pages keep their links.

## How AI tools built this

I built this with Claude Code (Claude Opus) in the terminal, one session and one Git worktree per
assignment, from a plan file with the brief, what was done and what was left. I reviewed every diff,
ran the checks myself and approved each commit, merge, deploy and portal submission.

What the AI did well:

- Scaffolding I would have typed slowly: the route with `streamText` and the UI message stream, the
  zod schema with a `.describe()` per field, the RTL tests that feed `fetch` a hand-written stream
  chunk by chunk so every state between Send and the finished answer can be asserted.
- Narrowing bugs with experiments instead of guesses. The React #418 hydration error appeared only in
  Lighthouse; it ran Playwright against production changing only the user agent, proved the cause was
  the cached shell Vercel serves to bots, and the fix was one config line.
- Measuring what I could not see: NVDA's log level 12 writes every phrase it sends to the speech
  synthesizer, which showed that the streamed answer was never read aloud (FE-10).

Where it was wrong, and what I changed:

- **Version drift.** Its memory of Next.js and the AI SDK lagged the installed versions (Next 16.5,
  AI SDK 7), so the rule became: read the docs for this version before writing code. The repo's
  `AGENTS.md` says the same to any assistant.
- **"Accessible" that was not.** The first chat put `aria-busy` on a live log to read the answer at the
  end. The code looked right, and NVDA read nothing. Only measuring with a real screen reader caught it.
- **A disabled button that drops focus.** Its Send button was `disabled` with an empty box; keyboard
  users fell back to the top of the page after every answer. Found in the FE-10 keyboard pass.
- **Local is not production.** A cut stream is a network error on localhost but a clean close on
  Vercel (and in Safari's engine), so the first fix only worked locally. The transport now treats any
  stream without its finish chunk as a cut.
- **Green tests that hid a gap.** In FE-09 I broke Retry on purpose (`sendMessage` instead of
  `regenerate`): format, lint and types passed, and only new tests caught it. Before that, Retry was
  covered only by an e2e.
- **This assignment.** The cross-browser pass it set up found the double-tap bug above. Its first fix
  for WebKit's late hydration in the tests refilled the same text, which React ignores; clearing the box
  first fixed it.

Rules I added to the lab's [`CLAUDE.md`](../CLAUDE.md) after AI mistakes in FE-04 include: file names that
differ by more than letter case, validating against exported constants, and no silent no-ops in forms.

## Details by assignment

The sections below keep what each assignment added, in order.

### Also here (FE-05)

- **Routes and layout.** `/` (designer), `/scenes`, `/scenes/[id]`, `/settings`, `/health`,
  `/api/health` and `/api/chat`. One root layout with the lab's bar and a nav that marks the
  current screen.
- **Server Components by default.** Client components only where the browser is needed: the nav
  (current path), and the chat with the strip preview (`Designer`, which shares the applied scene
  between them).
- **Tailwind 4 on the lab's tokens.** `globals.css` imports `../src/tokens.css` into Tailwind's
  base layer and maps the palette to `@theme`.
- **Health page with fetched data.** The deployment and commit Vercel built, this lab's last CI
  run on `main` from the GitHub API (cached for two minutes, never part of the built page), and
  which chat model answers.

### Deploys

Vercel builds this folder (Root Directory `light-designer`). A push to `main` deploys to
production; a push to any other branch, or a pull request, gets its own preview URL.
`GROQ_API_KEY` is set for Production and Preview in the Vercel project.

### The streaming chat (FE-06)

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

### Tool results (FE-07)

The model does not describe the light in words only: it calls a tool on the server, and the chat
draws the call as a component through its whole lifecycle.

- **Tool definition:** [`src/lib/ai/tools.ts`](src/lib/ai/tools.ts). Zod schema, `execute`, and the
  typed `DesignerMessage` the client uses.
- **Its rendering:** [`src/components/chat/ToolPart.tsx`](src/components/chat/ToolPart.tsx).
- **Wiring:** `tools` and `stopWhen: isStepCount(2)` in the route, so after the tool answers the
  model writes a sentence about the result.

#### Tool contract: `designScene`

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

#### The four states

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

#### Try it

- Any mood ("something calm that breathes") gives a scene card. **Apply to strip** lights the
  Preview below the chat.
- In demo mode, the word **broken** makes the demo send a cross fade with one color, so the tool
  fails on purpose and the error state shows. Demo mode also holds "Building the frames" for 600
  ms; the real tool takes about a millisecond.

### The colors the strip really shows

A card used to show only the first color of a cross fade, and the colors you asked for even when the
strip cannot do them. Its firmware fades only between red, green and blue, and breathes or flashes
only in seven colors.

- **Cross fade:** [`FadeRibbon.tsx`](src/components/FadeRibbon.tsx) lays one loop of the fade out
  flat: the colors you asked for on top, the two the strip goes between below, and a line that moves
  over both in step with the preview. A sentence says why they differ, or nothing does when they match.
- **Breathing and flashing:** a second chip names the built-in color, only when it is another one.
- **The sentence under the card:** the model used to praise the orange and gold it had picked while the
  strip went from red to green. The tool now answers it with the colors on the strip
  (`noteForModel` in [`tools.ts`](src/lib/ai/tools.ts)) instead of the settings and the frames.

All three come from the same functions that build the frames
([`bledom.ts`](../strip-bench/bledom.ts)), so the card cannot promise one color and send another.

### Saved scenes

**Save scene**, next to Apply, keeps a scene in one press. It asks for a name only when the scene's own
is taken or too long. `/scenes` draws the list as a strip with one LED per scene, up to eight, each
running its effect, and the open one lights the desk below. The open scene is the address
(`/scenes/sunset-loop`), so it can be bookmarked and Back works.

- **In the browser, checked on the way in.** The list lives in `localStorage` under
  `light-designer:scenes:v1` and goes through the strip bench's rules
  ([`scenes.ts`](../strip-bench/scenes.ts)): eight scenes, unique names, every stored field checked.
  If the browser refuses to store it, scenes work for the visit and the screen says so.
- **One list, one strip.** Every card, `/scenes` and other open tabs read the same list, so deleting a
  scene brings the button back on its card. A scene applied from `/scenes` shows in the designer.
- **The focus never falls to the page.** Saving moves it to "See your scenes", a taken name to the
  field, deleting to Undo, and Undo back to the LED.
- **An address works only where it was saved.** There are no accounts, so a scene opened in another
  browser says that instead of showing an empty screen.

### Failures, empty states and edge cases (FE-08)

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
| Empty input                | Nothing or only spaces in the box                   | Send stays unavailable (`aria-disabled`, keeps focus); Enter does nothing          | existing behavior                           |
| No results                 | A message with nothing to do with light             | The model (or demo mode) says what it can do and suggests what to ask              | unit (demo fallback)                        |
| First run                  | Open the designer                                   | "Start with a mood." and five ideas that fill the box                              | e2e                                         |
| Slow response              | DevTools → Network → Slow 4G                        | "Thinking…" until the first word; Stop works the whole time                        | e2e (FE-06)                                 |
| A screen throws            | Any render error in a route                         | [`error.tsx`](src/app/error.tsx): "This screen did not load", Try again, link home | unit (`error.test.tsx`)                     |
| Unknown address            | `/anything`                                         | The not-found screen (FE-05)                                                       | e2e                                         |

#### Sabotage on the live URL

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

#### Retry

**Retry message** sends the last message again with `regenerate()`: the message is not added
twice, and a partial answer is replaced. A double click starts one request: a ref is set on the
first click, before React re-renders, and the button is disabled while a request runs. The
mid-stream e2e test double-clicks it and counts the requests.

#### Layout shift and Safari

An e2e test sums the layout shifts from the first paint to the end of an answer with its scene
card (Chromium's Layout Instability API) and fails at 0.1, the threshold of a "good" CLS. It
measured 0.006 before two fixes and 0 after: the assistant's bubble has a fixed width, so it no
longer widens word by word, and the model notice has the same box while it loads.

The chat already uses `dvh` units, `overscroll-behavior: contain` on the log and a 17 px text box
(iOS zooms into inputs under 16 px). Since FE-11 the e2e suite also runs in Firefox and WebKit
(see [Cross-browser pass](#cross-browser-pass-fe-11)).

### Tests (FE-09)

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
