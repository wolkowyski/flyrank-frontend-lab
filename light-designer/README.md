# Light designer

The AI app of my FlyRank Front-end track: you describe a mood and it answers with a light for the
LED strip behind my monitor. Every screen from the [spec](SPEC.md) has a route (FE-05), the
designer screen is a streaming chat (FE-06), and its answers come with a scene built by a
server-side tool (FE-07).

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
