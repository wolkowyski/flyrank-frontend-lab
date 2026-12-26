# Signature hero

Week 8 assignment: write a fragment shader and ship it as a fullscreen hero with real content
on top.

Live: https://wolkowyski.github.io/flyrank-frontend-lab/hero/

## The idea

My portfolio lays out my work as the nodes of a NUMA machine: systems, backend, university
and, with this track, frontend. The hero draws those four nodes as light, joined by links with
data pulses running along them. The cluster drifts slowly and leans toward the cursor. It is
mine because no template has these four colors in this arrangement, and I can explain why each
one is there.

Written from scratch in GLSL ES 3.0 on raw WebGL2, with no three.js, so the page loads about
4 kB of gzipped script instead of a 3D engine.

## The shader

[`hero.frag`](hero.frag) is commented section by section:

1. Palette: the portfolio colors, brightened to glow on a dark ground.
2. Noise: hash, value noise and five-octave fbm.
3. Node layout: right side on wide screens, bottom on tall ones; slow drift plus a lean toward
   the pointer.
4. Coordinates: `uv` for screen position, `p` corrected for aspect so circles stay round.
5. Ground: domain-warped fbm that bends around the cursor.
6. Links and pulses: distance to each segment, color blended between its two nodes, one pulse
   per link on its own schedule.
7. Nodes: bright core, soft halo, out-of-sync breathing.
8. Readability: the shader darkens the side where the headline sits.
9. Finish: tone curve, vignette and grain against banding.

Uniforms used: all three, `u_time`, `u_resolution` and `u_mouse`. The third component of `u_mouse`
is how much the pointer pulls: it eases in from 0, so the first move is not a jump.

## Fallback and performance, in one line

The pixel ratio is capped at 1.5, the loop stops when the tab is hidden or the hero scrolls
off screen, and with reduced motion (or no WebGL2) you get the same palette as one still frame
or a CSS gradient.

More detail:

- Time only advances while the loop runs, so coming back to the tab does not jump.
- If the system takes the graphics card away (a driver update, a phone short of memory), the CSS
  gradient shows until it comes back, and then the shader is built again.
- The pointer the shader sees is eased toward the real one with a frame-rate-independent
  half-life (`frame.ts`), so a flick of the mouse becomes a slow lean.
- The canvas fades in over a CSS gradient with the same layout, so there is no black flash
  before the first frame.
- Text contrast is designed in: the headline side is darkened inside the shader, and the text
  is near-white on a near-black ground.

## Tests

`frame.test.ts` covers the pixel ratio cap, when the loop runs and the pointer easing. The
end-to-end suite checks that the page has no console errors, passes axe and recovers from a lost
context.
