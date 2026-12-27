<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/logo-dark.svg"><img src="docs/img/logo-light.svg" alt="Frontend lab, next to four linked lights: red, blue, green and a larger violet one" width="440"></picture>

# FlyRank Frontend Lab

**Six small web pages, each one built around a single front-end problem.**

My assignments for the Front-end AI Engineering track of the FlyRank AI internship. I come from backend, so I picked what backend people tend to skip.<br><b><a href="https://wolkowyski.github.io/flyrank-frontend-lab/">Open the live site</a></b>: every piece can be used right there, with nothing to install. It is where the exercises of <a href="https://wolkowyski.github.io/flyrank/">my portfolio</a> open.

<a href="#on-windows"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/en/download-windows-dark.svg"><img src="docs/img/en/download-windows-light.svg" alt="Run it on Windows" height="46"></picture></a>
<a href="#on-linux-and-macos"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/en/download-linux-dark.svg"><img src="docs/img/en/download-linux-light.svg" alt="Run it on Linux" height="46"></picture></a>

<a href="https://wolkowyski.github.io/flyrank-frontend-lab/"><img src="https://img.shields.io/badge/live-GitHub%20Pages-6B3A8A?style=flat-square" alt="live: GitHub Pages"></a>
<a href="https://github.com/wolkowyski/flyrank-frontend-lab/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/wolkowyski/flyrank-frontend-lab/ci.yml?branch=main&style=flat-square&label=tests" alt="CI"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-6e7681?style=flat-square" alt="license: MIT"></a>

<img src="https://img.shields.io/badge/React%2019-087EA4?style=flat-square&logo=react&logoColor=white" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Vite%208-6B3A8A?style=flat-square&logo=vite&logoColor=white" alt="Vite 8">
<img src="https://img.shields.io/badge/three.js-18201D?style=flat-square&logo=threedotjs&logoColor=white" alt="three.js">
<img src="https://img.shields.io/badge/WebGL2-7E2D27?style=flat-square&logo=webgl&logoColor=white" alt="WebGL2">
<img src="https://img.shields.io/badge/Next.js%2016-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
<img src="https://img.shields.io/badge/Vitest-4C6026?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
<img src="https://img.shields.io/badge/Playwright-2E7D32?style=flat-square" alt="Playwright">

**English** · [Español](README.es.md)

[The problem](#-the-problem) &nbsp;·&nbsp;
[What it does](#-what-it-does) &nbsp;·&nbsp;
[Installation](#-installation) &nbsp;·&nbsp;
[Features](#-features) &nbsp;·&nbsp;
[How it works](#-how-it-works) &nbsp;·&nbsp;
[How quality is checked](#-how-quality-is-checked) &nbsp;·&nbsp;
[Limits](#-limits) &nbsp;·&nbsp;
[Questions](#-questions)

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/all-phone.webp">
  <img src="docs/img/all.webp" alt="The six pieces running at once: a dark wall with artworks, a chat that designs a light, a dialog driven with the keyboard, two buttons that change state, a monitor with an LED strip in 3D and four linked lights next to a name" width="100%">
</picture>

<sub>Six seconds of each piece, recorded from the site.</sub>

</div>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/problem-dark.svg"><img src="docs/img/icons/problem-light.svg" alt="" width="26" align="absmiddle"></picture> The problem

| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/window-dark.svg"><img src="docs/img/icons/window-light.svg" alt="" width="36" align="absmiddle"></picture><br>Buttons that say nothing | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/keys-dark.svg"><img src="docs/img/icons/keys-light.svg" alt="" width="36" align="absmiddle"></picture><br>Pages that need a mouse | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/speed-dark.svg"><img src="docs/img/icons/speed-light.svg" alt="" width="36" align="absmiddle"></picture><br>Graphics for everyone |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                              You press, the screen stays the same, and you press again. Now the order went out twice.                                                               |                                                      A dialog opens and the keyboard stays behind it. Whoever does not use a mouse cannot get in, or out.                                                      |                                                      A 3D engine downloads on a phone that asked to save data, and keeps drawing when nobody is looking.                                                       |

A screenshot shows none of this, so each piece of the lab takes one of these problems and solves it where you can try it.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/what-dark.svg"><img src="docs/img/icons/what-light.svg" alt="" width="26" align="absmiddle"></picture> What it does

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/img/en/map-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/img/en/map-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/en/map-dark.svg">
  <img src="docs/img/en/map-light.svg" alt="Five static pages on GitHub Pages and one app on Vercel. Light hunt reads the Cleveland Museum of Art. Strip bench and Light designer share bledom.ts, a port of my OpenRGB driver" width="100%">
</picture>

Each folder is one piece, with its own page, its tests and its notes. Two of them drive the same thing, the LED strip behind my monitor, with the protocol of [the driver I wrote for it](https://github.com/wolkowyski/OpenRGB_Custom).

| Week | Piece                                                                                       | What it shows                                                                                                                                    |
| :--: | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
|  1   | This repository                                                                             | License, rules for an AI assistant and commits with a convention from day one. [A critique](docs/fe-01/README.md)                                |
|  2   | [Saved scenes, built twice](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/) | The same feature from a one-line prompt and from a spec, compared. [Workflow](docs/fe-04/WORKFLOW.md)                                            |
|  3   | [Light hunt](https://wolkowyski.github.io/flyrank-frontend-lab/light-hunt/)                 | A React app built with AI, one small prompt at a time. [Prompts and fixes](light-hunt/README.md)                                                 |
|  3   | [Light designer](https://light-designer-rouge.vercel.app)                                   | A chat that streams its answer and calls a tool on the server. Seven of the fifteen assignments went into it. [README](light-designer/README.md) |
|  4   | [Accessible components](https://wolkowyski.github.io/flyrank-frontend-lab/playground/)      | A dialog, tabs and a disclosure by hand, next to shadcn/ui. [What I missed](playground/NOTES.md)                                                 |
|  6   | [Buttons with a brain](https://wolkowyski.github.io/flyrank-frontend-lab/buttons/)          | Every state visible, and motion you can interrupt. [Timing](buttons/README.md)                                                                   |
|  7   | [Strip bench](https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/)               | My LED strip in 3D, with the real protocol. [Performance](strip-bench/README.md)                                                                 |
|  8   | [Signature hero](https://wolkowyski.github.io/flyrank-frontend-lab/hero/)                   | A full-screen shader written from scratch. [The shader](hero/hero.frag)                                                                          |
|  8   | [Cursada](https://cursada-wolkowyski.vercel.app)                                            | The track's capstone, a study calendar in a repository of its own. [Repository](https://github.com/wolkowyski/cursada)                           |

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/install-dark.svg"><img src="docs/img/icons/install-light.svg" alt="" width="26" align="absmiddle"></picture> Installation

To try it there is nothing to install: [open the site](https://wolkowyski.github.io/flyrank-frontend-lab/). To run your own copy you need [Node.js](https://nodejs.org) 22 or newer and [Git](https://git-scm.com). No account and no key.

### On Windows

```powershell
git clone https://github.com/wolkowyski/flyrank-frontend-lab.git
cd flyrank-frontend-lab
npm ci
npm run dev
```

### On Linux and macOS

```bash
git clone https://github.com/wolkowyski/flyrank-frontend-lab.git
cd flyrank-frontend-lab
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) and pick a piece.

<details>
<summary><b>The light designer, which is an app of its own</b></summary>

It has a server, so it runs apart. From the same folder:

```bash
cd light-designer
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Without a key it answers in **demo mode**: fixed rules, through the same route, stream and tool as the real model, and the screen says so. To use the model, copy `.env.example` to `.env.local` and paste a [free Groq key](https://console.groq.com/keys), which asks for no card.

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/features-dark.svg"><img src="docs/img/icons/features-light.svg" alt="" width="26" align="absmiddle"></picture> Features

### What is my button doing right now?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/buttons-phone.webp">
  <img src="docs/img/buttons.webp" alt="Send is pressed four times: it says Sending, counts three dropped clicks and ends in Sent. Then Deploy fails, turns red, says Retry deploy, and works the second time" width="100%">
</picture>

Two buttons that show every state: ready, working, done and failed, each with its color, its icon and its words. A click that arrives while they work is counted and dropped, so pressing fast never sends twice. Under each button, a map of its states lights up the one it is in. With reduced motion the movement goes away and every state stays.

### Which bytes does this color send?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/bench-phone.webp">
  <img src="docs/img/bench.webp" alt="A desk in 3D with a monitor and a light behind it. The light breathes in purple, turns violet, orange, yellow and green, the view turns to the side, and then it jumps between seven colors. The table below shows the bytes of each setting" width="100%">
</picture>

The LED strip behind my monitor, rebuilt in the browser. You choose an effect, a color, a speed and a brightness, and the table lists the nine-byte frames my driver would write to the real strip, with the bytes that changed lit up. It also shows what the strip cannot do: it knows seven colors for its effects, so yours becomes the nearest one.

### Can I just ask for a light?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/designer-phone.webp">
  <img src="docs/img/designer.webp" alt="Someone asks for something calm that breathes. A card appears with the strip unlit, then lit in blue with its settings and frames, and the explanation streams in. Apply to strip lights the preview, which starts to breathe" width="100%">
</picture>

You describe a mood and the answer arrives word by word. The model calls a tool on the server, the server checks every value, and nothing reaches the strip until you press the button. You can stop it halfway, and each failure says what happened and how to try again. This recording is in demo mode.

### What hangs on the wall today?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/hunt-phone.webp">
  <img src="docs/img/hunt.webp" alt="A dark wall with artworks under small brass lamps. Two of them are saved and their lamps get brighter, and the Saved view shows only those two" width="100%">
</picture>

Up to twenty works about light, picked at random from the [Cleveland Museum of Art](https://openaccess-api.clevelandart.org/), different on each visit. You can search the collection, and what you save stays in your browser. I built it with an AI in six small steps, and its notes have every prompt and the eight mistakes I fixed.

### Does it work without a mouse?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/playground-phone.webp">
  <img src="docs/img/playground.webp" alt="Only with the keyboard: the arrows change tabs and wrap around, Enter opens a section and then a dialog, Shift Tab goes to its last button, Tab comes back to the first field, and Esc returns to the button that opened it" width="100%">
</picture>

A dialog, tabs and a disclosure written by hand from the [WAI-ARIA patterns](https://www.w3.org/WAI/ARIA/apg/), with the same ones from shadcn/ui beside them. After building mine I read the code of the library, and the notes tell what it handled and I had not. The page also shows which key you are pressing; the big key names were added to the recording.

### Who am I, in four lights?

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/hero-phone.webp">
  <img src="docs/img/hero.webp" alt="A dark page with the name Braian Wolkowyski and four linked lights, red, blue, green and violet, that drift and lean slowly toward the pointer" width="100%">
</picture>

The four areas of my portfolio, linked like the nodes of a NUMA machine. It is a [fragment shader](hero/hero.frag) written from scratch, with a comment for each part. The whole page is 10 kB of code, and it stops when nobody is looking.

### And also

<table><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/window-dark.svg"><img src="docs/img/icons/window-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Light&nbsp;and&nbsp;dark</b></td><td>It follows the system, or the choice you made in my portfolio: both sites share an address.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/notes-dark.svg"><img src="docs/img/icons/notes-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Scenes</b></td><td>The strip bench and the light designer keep up to eight each, in your browser, and two open tabs share them.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/branch-dark.svg"><img src="docs/img/icons/branch-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Built&nbsp;twice</b></td><td>The two <code>drill/</code> branches keep both versions of the week 2 exercise, to compare them.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/shield-dark.svg"><img src="docs/img/icons/shield-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Failures</b></td><td>Add <code>?sabotage=429</code>, <code>midstream</code> or <code>badjson</code> to the light designer, and the next message fails that way.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/activity-dark.svg"><img src="docs/img/icons/activity-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>Health</b></td><td><a href="https://light-designer-rouge.vercel.app/health">Which build is live</a>, whether the tests passed and which model answers.</td></tr><tr><td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/report-dark.svg"><img src="docs/img/icons/report-light.svg" alt="" width="22" align="absmiddle"></picture> &nbsp;<b>State&nbsp;log</b></td><td>The buttons page lists each change with its time, to check the motion against the numbers.</td></tr></table>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/how-dark.svg"><img src="docs/img/icons/how-light.svg" alt="" width="26" align="absmiddle"></picture> How it works

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/img/en/loading-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/img/en/loading-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/en/loading-dark.svg">
  <img src="docs/img/en/loading-light.svg" alt="The strip bench opens with a drawing. The 3D view loads if there is WebGL2, nobody asked for less motion or data, and it is about to be seen; then it draws only on screen and when something moves" width="100%">
</picture>

The 3D view is the heaviest thing here, so it waits its turn. If it cannot start, or the download fails, the drawing stays and the controls and the table work the same. With a steady color it stops drawing until you touch something.

<details>
<summary><b>What each page downloads</b></summary>

| Page                          | Compressed |
| ----------------------------- | ---------: |
| Index                         |      11 kB |
| Signature hero                |      10 kB |
| Light hunt                    |      81 kB |
| Buttons with a brain          |      83 kB |
| Accessible components         |     121 kB |
| Strip bench, with the 3D view |     274 kB |

First visit to the built site, in Chrome, compressed with gzip as GitHub Pages does. It counts the code. The typeface adds 47 kB and the pictures come as you scroll; a recording downloads only if you press play. React takes about 70 kB on every page that uses it.

</details>

<details>
<summary><b>The states of a button</b></summary>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> idle
    idle --> loading: click
    loading --> success: it worked
    loading --> error: it failed
    success --> idle: a moment later
    error --> loading: click, the retry
    loading --> loading: click, dropped
```

Anything that is not in the drawing is ignored. It is a pure function in [`machine.ts`](buttons/machine.ts), so every rule is tested without a browser.

</details>

<details>
<summary><b>From a sentence to a light</b></summary>

```mermaid
sequenceDiagram
    actor You
    participant Page
    participant Server
    participant Model
    You->>Page: something calm that breathes
    Page->>Server: the whole conversation
    Server->>Server: limits, and only text and scenes
    Server->>Model: message and tool
    Model-->>Server: designScene(breathing, blue, 20, 35)
    Server->>Server: check the values, build the frames
    Server-->>Page: the scene card
    Model-->>Page: why it fits, word by word
    You->>Page: Apply to strip
```

The key stays on the server. The model is Groq's free tier, or the fixed rules of demo mode. [More in its README](light-designer/README.md#architecture).

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/check-dark.svg"><img src="docs/img/icons/check-light.svg" alt="" width="26" align="absmiddle"></picture> How quality is checked

Every push runs the same checks in [GitHub Actions](.github/workflows/ci.yml), and the site is published only when all of them pass.

- **Format, lint and types.** Prettier, oxlint with the React and accessibility rules, and TypeScript in strict mode, without `any`.
- **Unit and component tests.** Vitest with Testing Library, which looks for things by their role and name, as a screen reader does. The logic is in pure functions: the button, the frames, the shader's timing.
- **End to end.** Playwright on the built site, at computer and phone sizes. Each page loads without errors, fits the screen and passes axe at WCAG 2.2 AA, in light and in dark. The light designer also runs in Firefox and in Safari's engine.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/limits-dark.svg"><img src="docs/img/icons/limits-light.svg" alt="" width="26" align="absmiddle"></picture> Limits

- The strip bench does not talk to a real strip. Its frames are the driver's, but the speed of the effects is a guess: the strip does not publish it.
- The 3D view turns only with a mouse or a finger. Everything else works with the keyboard.
- Saved scenes stay in the browser that saved them: there are no accounts, so they do not follow you to another device.
- It was not tried on a real iPhone, only on Safari's engine and at an iPhone's size.

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/questions-dark.svg"><img src="docs/img/icons/questions-light.svg" alt="" width="26" align="absmiddle"></picture> Questions

<details>
<summary><b>Does any of this cost money?</b></summary>

No. GitHub Pages and Vercel's hobby plan are free, the museum asks for no key, and the model runs on Groq's free tier, on an account with no card. If the quota runs out, the chat says so.

</details>

<details>
<summary><b>Why is there a CLAUDE.md in the repository?</b></summary>

It was the first assignment: to write down the stack and the rules an AI assistant has to follow here. It grew with the mistakes of the week 2 exercise. [Read it](CLAUDE.md).

</details>

<details>
<summary><b>What part did AI tools have in this?</b></summary>

Working with them is what the track teaches. Three write-ups tell what I asked, what came back wrong and what I changed: [Light hunt](light-hunt/README.md#what-i-fixed-by-hand), [Light designer](light-designer/README.md#how-ai-tools-built-this) and [the same feature twice](docs/fe-04/WORKFLOW.md).

</details>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/dev-dark.svg"><img src="docs/img/icons/dev-light.svg" alt="" width="26" align="absmiddle"></picture> Contributing

```bash
npm run format:check && npm run lint && npm run typecheck
npm test                # unit and component tests, also the light designer's
npm run build
npm run e2e             # in the Chrome you have installed
```

The types and the tests include the light designer, so run `npm ci` inside `light-designer/` once before. Its own end-to-end suite is in [its README](light-designer/README.md#run-it).

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/icons/license-dark.svg"><img src="docs/img/icons/license-light.svg" alt="" width="26" align="absmiddle"></picture> License

[MIT](LICENSE), by Braian Wolkowyski. The artworks and their data come from the [Cleveland Museum of Art Open Access](https://openaccess-api.clevelandart.org/), CC0. The dialog, the tabs and the button in `playground/shadcn/` were generated by [shadcn/ui](https://ui.shadcn.com), also MIT.
