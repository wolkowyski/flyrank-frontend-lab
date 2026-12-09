# Light designer: spec

The AI app of my FlyRank Front-end track (FE-05 to FE-11). One page of what it is, so every
assignment after the skeleton builds on the same plan.

## The idea

Behind my monitor there is an LED strip with a BLEDOM controller. The lab's
[strip bench](../strip-bench/) already drives a 3D copy of it with the real protocol. The light
designer adds a conversation on top: you describe a mood ("warm light to read by", "something calm
that breathes") and the designer answers, streaming, with a scene: color, mode, speed and
brightness. The scene shows as a component with a live preview and the protocol frames it would
send. Applying it asks first: to the preview always, and to the real strip over Web Bluetooth
where the browser allows it (a stretch goal, see the strip bench's README).

## Who it is for

Me first, and anyone who reviews the track: it has to work in any browser, at no cost to anyone.

## Screens

| Route          | Screen        | What it does                                                     | Built in |
| -------------- | ------------- | ---------------------------------------------------------------- | -------- |
| `/`            | Designer      | The chat, streaming answers, the proposed scene with its preview | FE-06/07 |
| `/scenes`      | Saved scenes  | Scenes you kept, to apply again                                  | FE-07    |
| `/scenes/[id]` | One scene     | Its settings, its protocol frames, and apply with confirmation   | FE-07    |
| `/settings`    | Settings      | Which model answers: Chrome's built-in model or demo mode        | FE-06    |
| `/health`      | Health        | App up, which build, the lab's CI, the model in this browser     | FE-05    |
| `/api/health`  | Health (JSON) | The same, for scripts                                            | FE-05    |
| `/api/chat`    | Chat route    | Server route for demo mode, with rate and duration limits        | FE-06/11 |

## The model, at no cost

1. **Chrome's built-in model** (Gemini Nano, Prompt API) runs on the visitor's device. No key.
2. **Demo mode** everywhere else: a rule-based designer that builds the scene from keywords and
   streams it for real from `/api/chat`. The screen says it is demo mode.

A paid API with a key stays out: nobody pays, and nothing secret lives in the repo.

## Stack

Next.js 16 (App Router, Server Components by default, Cache Components), Tailwind 4 on the lab's
tokens, TypeScript strict, deployed on Vercel with a preview per push. The lab's other pages stay
on GitHub Pages. Tests run with the lab's Vitest and Playwright + axe.

## Out of scope

Accounts and a database: saved scenes live in the browser, like the strip bench's.
