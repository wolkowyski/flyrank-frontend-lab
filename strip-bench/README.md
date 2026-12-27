# Strip bench

Week 7 assignment: ship one interactive 3D experience in the browser, responsibly.

Live: https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/

## What I built

The ELK-BLEDOM Bluetooth LED strip behind my monitor, rebuilt in 3D with React Three Fiber.
I wrote an [OpenRGB driver for these strips](https://github.com/wolkowyski/OpenRGB_Custom), and
this page uses the same protocol code ported to TypeScript ([`bledom.ts`](bledom.ts)):

- Pick one of the driver's seven modes (Direct, Breathing, Flashing, Jump 7, Jump RGB, Cross
  fade, Off), a color, speed and brightness. The strip, the glow on the wall and the light on
  the desk change with it.
- Below the view, the table lists the exact 9-byte frames the driver would write to the strip.
  The tests check them against frames worked out by hand from the C++ header. A byte lights up when it
  changes, so you see which part of the frame each control writes.
- The page explains the strip's quirks the way the driver handles them: effects only exist in
  seven preset colors, so your color snaps to the nearest one; cross fades only exist between
  pairs of red, green and blue.

Interaction beyond orbiting: every control changes materials and lights in the scene, and the
camera orbits with mouse, touch or keyboard inside fixed limits, so you cannot lose the desk.

With the keyboard, Tab reaches the view and a line on it says the keys: the arrows turn it, + and −
move closer and away, and Home brings back the first view. The keys belong to the view only while it
has the focus; anywhere else the arrows scroll the page, and with Ctrl, Alt or Cmd they are always the
browser's. The rules and the limits are in [`orbit.ts`](orbit.ts), and the mouse uses the same limits.
With reduced motion the view jumps to its new place instead of gliding.

## Saved scenes (FE-04)

Below the controls, "Save scene" keeps the current settings under a name in `localStorage`
(`strip-bench:scenes:v1`), so a setup survives a reload and shows in every open tab. Names are unique ignoring case and
accents, up to 30 characters, and up to 8 scenes. Whatever is read back from storage is checked
field by field against the protocol limits, and bad entries are dropped instead of breaking the
page. If the browser blocks site data, scenes still work for the visit and the panel says so.
The rules live in [`scenes.ts`](scenes.ts), the form and list in [`ScenePanel.tsx`](ScenePanel.tsx).

This feature was built twice for the AI workflow drill; the comparison is in
[`docs/fe-04/WORKFLOW.md`](../docs/fe-04/WORKFLOW.md).

## Loading responsibly

- **No model file.** The desk, monitor and 60 LEDs are boxes built in code. The LEDs are one
  `InstancedMesh` (one draw call) and the wall glow is a single additive plane with a gradient
  texture drawn on a canvas at startup, instead of real-time shadows or a bloom pass.
- **Lazy canvas.** three.js and React Three Fiber live in their own chunk (190 kB gzipped). The
  page itself is 7 kB of JavaScript and shows an SVG drawing of the same scene; the 3D chunk is
  requested only when the viewer comes within 200 px of the screen.
- **Drawn when it matters.** The scene stops while the viewer is scrolled away, and with a steady
  color, or reduced motion, it draws only when a setting or the camera changes.
- **Fallbacks.** With reduced motion, the data saver on, or 2 GB of memory or less, the drawing
  stays and a button offers the 3D view. With reduced motion the effects also hold still, at a
  moment when the strip is lit. Without WebGL2, or if the chunk cannot download or start, the
  drawing is all you get, with a note saying why; the controls and the frames keep working.
- **Pixel ratio** capped at 1.5, and `touch-action: none` only on the canvas so a finger on the
  scene orbits it instead of scrolling the page.
- **Flashing is capped** at 2.5 flashes per second in the preview, whatever the effect and the
  speed, to stay under the WCAG 2.3.1 limit of three: Jump 7 counts too, since its colors go from
  dark to bright three times in each round. A real strip can flash faster; a web page should not.

## Performance note (the FE-10 lens)

| Measure                                                        | Result                                                |
| -------------------------------------------------------------- | ----------------------------------------------------- |
| JavaScript before the 3D view                                  | 6.8 kB gzipped (page) plus the shared React runtime   |
| 3D chunk, loaded on demand                                     | 192 kB gzipped (three.js 0.188 + React Three Fiber 9) |
| Model data                                                     | 0 kB, geometry is generated                           |
| Frame rate, desktop 1280×900                                   | 175 fps, the refresh rate of my monitor               |
| Frame rate, phone emulation (390×844, DPR 3, CPU throttled 4×) | 175 fps                                               |

Frame rates come from the page's own "Show frame rate" counter in Chrome. The phone emulation
throttles the CPU but still uses my desktop GPU, so it shows the scene is not CPU-bound, not
how a real phone's GPU behaves.

Most of the weight is three.js itself. React Three Fiber's `<Canvas>` registers the whole library
so it can create any object from JSX; registering only the eleven classes the scene uses, with
`createRoot` and `extend`, took the chunk from 248 to 190 kB. I first used drei for the orbit
controls and then switched to the class three.js ships, which removed a dependency but did not
change the size.

| Draw calls per second              | Before | Now   |
| ---------------------------------- | ------ | ----- |
| An effect running (240 frames)     | 2,410  | 2,410 |
| A steady color                     | 2,420  | 0     |
| The viewer scrolled off the screen | 2,410  | 0     |

## With more time

- A per-LED mode for addressable strips, which the BLEDOM protocol cannot do.
- Connect to a real strip from the page with Web Bluetooth, sending the frames shown in the
  table. Chrome supports it; it needs a secure context and a user gesture.

## Tests

`bledom.test.ts` checks the frames, the preset and primary color rules, the effect codes the
driver picks, the two colors a cross fade really shows, the flash cap of every effect and the moment
held with reduced motion. `orbit.test.ts` checks where each key takes the camera and that it stops at
the limits. `loadPolicy.test.ts` checks when the 3D view loads on its own. `scenes.test.ts` covers the naming rules, the limit and what happens with
broken or unavailable storage; `ScenePanel.test.tsx` saves, loads and deletes through the page,
also with a second tab open.
