# Light designer: spec

The AI app of my FlyRank Front-end track (FE-05 to FE-11). One page of what it is, so every
assignment after the skeleton builds on the same plan.

## The idea

Behind my monitor there is an LED strip with a BLEDOM controller. The lab's
[strip bench](../strip-bench/) already drives a 3D copy of it with the real protocol. The light
designer adds a conversation on top: you describe a mood ("warm light to read by", "something calm
that breathes") and the designer answers, streaming, with a scene: color, mode, speed and
brightness. The scene shows as a component with a live preview and the protocol frames it would
send, and one button applies it to the strip preview.

## Who it is for

Me first, and anyone who reviews the track: it has to work in any browser, at no cost to anyone.

## Screens

| Route          | Screen        | What it does                                                    | Built in |
| -------------- | ------------- | --------------------------------------------------------------- | -------- |
| `/`            | Designer      | The chat, streaming answers, the scene tool's card, the preview | FE-06/07 |
| `/scenes`      | Saved scenes  | Scenes you kept, to apply again                                 | later    |
| `/scenes/[id]` | One scene     | Its settings, its protocol frames, and apply                    | later    |
| `/settings`    | Settings      | Which model answers: Groq or demo mode                          | FE-06    |
| `/health`      | Health        | App up, which build, the lab's CI, which chat model answers     | FE-05    |
| `/api/health`  | Health (JSON) | Build and CI, for scripts                                       | FE-05    |
| `/api/chat`    | Chat route    | Streams the answer from Groq or demo mode; limits in FE-11      | FE-06/11 |

## The model, at no cost

1. **Groq, free tier** (decided 2026-12-13): `openai/gpt-oss-20b` through the AI SDK, called
   from the `/api/chat` route handler. The key lives in a server environment variable only. No
   billing and no payment method on the Groq account. Groq's terms forbid training on what is sent
   and it keeps no inference data by default.
2. **Demo mode** when there is no key (a fresh clone, CI, the e2e suite) or `CHAT_MODE=demo`: a
   rule-based engine that streams a prepared answer through the same route. The screen says it is
   demo mode, not AI. A failure of the real model (429, network, provider error) shows as an error
   with Retry, never as a demo answer.

Gemini Nano (Chrome's built-in model) was the first plan and was dropped: it needs desktop Chrome
with a large GPU or 16 GB of RAM, so most reviewers could not use it, and the track's assignments
ask for a server route and server-side tools.

## Stack

Next.js 16 (App Router, Server Components by default, Cache Components), Tailwind 4 on the lab's
tokens, TypeScript strict, Vercel AI SDK 7 (`ai`, `@ai-sdk/react`, `@ai-sdk/groq`) with Zod,
deployed on Vercel with a preview per push. The lab's other pages stay on GitHub Pages. Tests run
with the lab's Vitest and Playwright + axe.

## Out of scope

Accounts and a database: saved scenes live in the browser, like the strip bench's. Driving the real
strip over Web Bluetooth, editing a scene by hand and a conversation history stay out of FE-06 to
FE-11.
