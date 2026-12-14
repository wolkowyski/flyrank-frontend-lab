# Accessibility and performance audit (FE-10)

An audit of the light designer in production (https://light-designer-rouge.vercel.app), what it
found, what changed and how each change was checked. Measure first, then fix: every change below
comes with the audit or test that failed before it and passes after it.

## How it was audited

| Tool                                 | What it checked                                                      | Where                   |
| ------------------------------------ | -------------------------------------------------------------------- | ----------------------- |
| Lighthouse 13.7 (PageSpeed Insights) | Mobile preset: Moto G Power, slow 4G. `/` and `/health`              | Production              |
| WAVE 3.3.4 (Chrome extension)        | Errors, contrast, alerts, in four states, the dynamic ones included  | `next start`, demo mode |
| NVDA 2026.3.2 with Chrome            | What a screen reader says while an answer streams, on Stop and Retry | `next start`, demo mode |
| Playwright, keyboard only            | The main flow with Tab, Shift+Tab and Enter, no clicks               | e2e, every push (CI)    |
| axe (WCAG 2.2 AA)                    | Every screen at 375 and 1280 px, the chat and its error states       | e2e, every push (CI)    |

The NVDA pass was automated: NVDA ran with its speech log on (`--log-level=12`), Playwright drove a
visible Chrome with the keyboard, and the log records each phrase NVDA sent to the synthesizer.
[`audit/nvda-before.txt`](audit/nvda-before.txt) and [`audit/nvda-after.txt`](audit/nvda-after.txt)
interleave what the driver did (`>>>`) with what NVDA said.

## Scores before

Production at df44a3a, 2026-12-13.

| Page      | Performance | Accessibility | Best practices | SEO | FCP   | LCP   | TBT   | CLS | Speed Index |
| --------- | ----------- | ------------- | -------------- | --- | ----- | ----- | ----- | --- | ----------- |
| `/`       | 100         | 100           | **96**         | 100 | 0.9 s | 0.9 s | 90 ms | 0   | 1.2 s       |
| `/health` | 100         | 100           | **96**         | 100 | 0.9 s | 0.9 s | 50 ms | 0   | 0.9 s       |

![Lighthouse mobile, / before](audit/before-home-mobile.jpg)
![Lighthouse mobile, /health before](audit/before-health-mobile.jpg)

Best practices lost 4 points to one console error, React #418 (hydration failed), on both pages:

![React #418 in Lighthouse's console audit](audit/before-console-error.jpg)

Lighthouse grades the first load only. The three real problems in the chat (the next sections) were
invisible to it: it does not press keys or listen to a screen reader.

## What changed

### 1. A hydration error that only bots saw

**Found:** Lighthouse logged React #418 on every page; Chrome on a desktop never did. Reproduced with
Playwright against production by changing only the user agent: with `Chrome-Lighthouse` in it, #418
every time; without it, never. Swapping documents settled the cause. A normal browser given the HTML
production serves to Lighthouse also failed, and Lighthouse given a normal browser's HTML did not.

**Cause:** Next.js renders the dynamic part of a page in a blocking mode for the bots on its
`htmlLimitedBots` list, Lighthouse among them, so they get blocking metadata. On Vercel every visitor
gets the same prerendered shell from the cache, so a bot got that shell with a payload rendered for
blocking mode, and the two did not match.

**Fix:** `htmlLimitedBots: /(?!)/` in [`next.config.ts`](next.config.ts), a pattern that matches no user
agent. Nothing is lost: every page's metadata is static, so the title and description are already in
the `<head>` of the shell for everyone, bots included.

**Evidence:** an e2e (`a crawler like Lighthouse gets the same streamed shell as a browser`) fails
without the fix (the crawler got a blocking render) and passes with it. The production error goes
away with the deploy: see the scores after.

### 2. Focus fell to the page when an answer ended, on Stop and on Retry

**Found** with the new keyboard-only e2e ([`e2e/keyboard.spec.ts`](e2e/keyboard.spec.ts)). Send and
Stop are one button so the focus stays put, but with the message box empty Send was `disabled`, and
a disabled button drops its focus to `<body>`. That happened at the end of every answer sent with the
button, and right after Stop. A keyboard user then had to Tab from the top of the page. Retry did the
same: the alert that holds it goes away as the message is sent again.

**Fix:** the empty Send is `aria-disabled` instead of `disabled`. It keeps the focus and says it is
unavailable, and `send()` already ignored an empty box. Retry hands the focus to the button that is
about to read Stop.

**Evidence:** the two keyboard tests failed before (`Expected: focused, Received: inactive`) and pass
now. In the NVDA pass (run with this fix in place), the focus is on the button after Stop and after
an answer ends, and NVDA says "unavailable" there; after Retry it says "Stop button".

### 3. The streamed answer was never read aloud

**Found** with NVDA (`audit/nvda-before.txt`). The conversation was a `role="log"` (polite live region)
with `aria-busy` while an answer streamed, meant to read the finished answer once. NVDA said nothing
while it streamed, and when it ended it said only the region's name, "Conversation with the light
designer". The answer itself was never read, after Stop or after Retry either.

**Fix:** the log is no longer live (`aria-live="off"`). One polite `<output>` (role `status`) says
"The designer is answering." when a message is sent, then reads the finished or stopped answer once:
"Light designer said:", the scenes it built ("Scene ready: Calm breathing."), then the text. Errors
keep speaking through their own `role="alert"`. Nothing is read word by word.

**Evidence:** the same script before and after this change (both with fix 2 in place):

| Step                      | NVDA before                                     | NVDA after                                                     |
| ------------------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| Send a message            | nothing                                         | "The designer is answering."                                   |
| Answer ends               | "Conversation with the light designer"          | "Light designer said: Scene ready: Calm breathing. Demo mode…" |
| Tab to Stop, Enter        | "Stop button", the region's name, "unavailable" | "Stop button", the partial answer, "unavailable"               |
| 429 error                 | "alert, The designer could not answer. …"       | the same, after "The designer is answering."                   |
| Shift+Tab to Retry, Enter | "Stop button", then only the region's name      | "The designer is answering.", "Stop button", then the answer   |

Component tests check the status text while streaming, at the end and after Stop; the e2e checks it
in a real browser.

## Keyboard-only pass

Run by [`e2e/keyboard.spec.ts`](e2e/keyboard.spec.ts) at 375 and 1280 px on every push, and again
with NVDA listening.

| Step                                | Keys                      | Result                                                                  |
| ----------------------------------- | ------------------------- | ----------------------------------------------------------------------- |
| Skip link, nav, conversation, ideas | Tab                       | Every control in order                                                  |
| Pick an idea                        | Enter                     | It fills the message box and focuses it                                 |
| Send                                | Enter                     | The answer streams in                                                   |
| Stop while it streams               | Tab to Stop, Enter        | It stops; the focus stays on the button                                 |
| Apply the scene                     | Shift+Tab to Apply, Enter | The preview changes; the focus stays on Apply                           |
| Retry after an error                | Shift+Tab to Retry, Enter | It resends; the focus moves to Stop                                     |
| Reach the conversation to scroll it | Tab                       | The log takes focus (`tabindex="0"`; axe `scrollable-region-focusable`) |

## WAVE

The web version of WAVE only sees the first load, so the extension ran on four states, each reached
with the keyboard. All four: **0 errors, 0 contrast errors, 0 alerts, AIM score 10/10**. Nothing to
justify.

| State                                               | Capture                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| An answer with its scene card, applied to the strip | [`audit/wave-1-designer-scene-applied.png`](audit/wave-1-designer-scene-applied.png) |
| Rate limited (429), the error with Retry            | [`audit/wave-2-rate-limited-429.png`](audit/wave-2-rate-limited-429.png)             |
| A tool call that fails (the scene card's error)     | [`audit/wave-3-tool-error.png`](audit/wave-3-tool-error.png)                         |
| `/health`                                           | [`audit/wave-4-health.png`](audit/wave-4-health.png)                                 |

![WAVE: an answer with its scene card, applied](audit/wave-1-designer-scene-applied.png)
![WAVE: the 429 error with Retry](audit/wave-2-rate-limited-429.png)
![WAVE: the scene card's error](audit/wave-3-tool-error.png)
![WAVE: /health](audit/wave-4-health.png)

## Performance: what Lighthouse suggests, and why it stays

Performance is 100 on both pages, CLS is 0 (the e2e measures it), and there are no bitmaps to size.
Lighthouse still lists three opportunities. None of them changes the score or harms a user, so they
are explained instead of chased:

- **Unused JavaScript, about 109 KiB.** Mostly the AI SDK chunk that `useChat` needs, with `zod`
  inside it. Our client code imports nothing from `zod`: its imports from `lib/ai/tools.ts` are types
  only, erased at build time. The SDK itself parses the response stream with `zod`, which is its peer
  dependency. The rest is react-dom.
- **Render-blocking CSS, about 130 to 140 ms.** One stylesheet, the tokens and Tailwind, needed for the
  first paint. Inlining it would trade a cached request for bytes in every HTML response.
- **Legacy JavaScript, 14 KiB.** Polyfills Next.js ships for its supported browsers.

## Scores after

Production at 8c86978 (the merge of this audit), 2026-12-13, with the same preset as before:
PageSpeed Insights, Lighthouse 13.7.0, mobile (Moto G Power, slow 4G).

| Page      | Performance | Accessibility | Best practices | SEO | FCP   | LCP   | TBT   | CLS | Speed Index |
| --------- | ----------- | ------------- | -------------- | --- | ----- | ----- | ----- | --- | ----------- |
| `/`       | 100         | 100           | **100**        | 100 | 0.9 s | 0.9 s | 0 ms  | 0   | 1.1 s       |
| `/health` | 100         | 100           | **100**        | 100 | 0.9 s | 0.9 s | 20 ms | 0   | 0.9 s       |

![Lighthouse mobile, / after](audit/after-home-mobile.jpg)
![Lighthouse mobile, /health after](audit/after-health-mobile.jpg)

Best practices went from 96 to 100 on both pages: the console has no errors now. The same Playwright
check that reproduced #418 with the `Chrome-Lighthouse` user agent loads both pages without errors.
FCP, LCP and CLS did not move; TBT and Speed Index vary a little between runs and were already in
the green.

Reports: [`/` before](https://pagespeed.web.dev/analysis/https-light-designer-rouge-vercel-app/htfk4qs0te63wpf9cah7xc?form_factor=mobile),
[`/` after](https://pagespeed.web.dev/analysis/https-light-designer-rouge-vercel-app/ihcjzbeekjaf5ts1xvul8a?form_factor=mobile),
[`/health` before](https://pagespeed.web.dev/analysis/https-light-designer-rouge-vercel-app-health/38wjtlorv4rn48bbgrwqoz?form_factor=mobile),
[`/health` after](https://pagespeed.web.dev/analysis/https-light-designer-rouge-vercel-app-health/1zo2hu34ifgc0ey1m1en0k?form_factor=mobile).
PageSpeed keeps reports for a limited time; the captures above are the lasting record.

## Against the brief and the A11y Project checklist

| Criterion                                            | Result                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Lighthouse mobile performance and accessibility ≥ 90 | 100 and 100 on both pages, before and after                                           |
| Zero WAVE errors on the audited pages                | 0 errors, 0 contrast errors, 0 alerts in all four states                              |
| Main flow by keyboard alone                          | Yes, in CI on every push (`e2e/keyboard.spec.ts`)                                     |
| Streamed output announced politely; Stop by keyboard | One polite announcement per answer, checked with NVDA; Stop reached with Tab          |
| Measurable differences                               | Best practices and console errors (after the deploy), focus and NVDA before and after |

The A11y Project checklist, item by item where it applies: `lang` and a unique `title` per page; one
`h1` and headings in order; landmarks (`header`, `nav` "Main", `main`, `footer`) and a skip link;
focus visible on every control (`:focus-visible`, 3 px outline); buttons for actions, links for
places; every form field labeled, errors in words and announced; no bitmaps, and each strip preview is
an `img` with a label that says what it shows; text contrast at AA on the shared tokens (WAVE: 0
contrast errors); targets at least 44 px; motion off with `prefers-reduced-motion`; no layout shift
while an answer streams; the page works at 375 px without sideways scroll. No video or audio, so the
media items do not apply.

## Known limits

- After Stop, NVDA says "unavailable" but not the button's new name, "Send": the name changes on the
  focused button and NVDA reads only the state change. The next Tab reads it in full.
- NVDA was driven by Playwright's keys, which reach Chrome but not NVDA's keyboard hook, so NVDA's own
  key echo was not part of the pass. Everything it spoke from Chrome's accessibility events is in the
  log.
- The NVDA and WAVE passes used the demo engine locally; Groq answers go through the same component.
