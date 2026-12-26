#version 300 es
// Signature hero: the four nodes of my portfolio (systems, backend, university, frontend) drawn
// as light, linked like the nodes of a NUMA machine, with data pulses running along the links.
// The whole picture leans gently toward the cursor.
precision highp float;

uniform float u_time;        // seconds the animation has actually run (it stops when hidden)
uniform vec2 u_resolution;   // canvas size in device pixels
uniform vec3 u_mouse;        // xy: pointer in device pixels, origin bottom-left; z: how much it pulls,
                             // 0 with no pointer and rising to 1, so the first move is not a jump

out vec4 outColor;

// ---------------------------------------------------------------------------------------------
// 1. Palette. The portfolio colors, lifted so they glow on a dark ground. The ground is the
//    portfolio's ink (#18201d) pushed darker so white text keeps its contrast.
// ---------------------------------------------------------------------------------------------
const vec3 GROUND     = vec3(0.055, 0.075, 0.068);
const vec3 SYSTEMS    = vec3(0.86, 0.40, 0.35);
const vec3 BACKEND    = vec3(0.42, 0.56, 1.00);
const vec3 UNIVERSITY = vec3(0.64, 0.78, 0.36);
const vec3 FRONTEND   = vec3(0.76, 0.52, 0.92);

// ---------------------------------------------------------------------------------------------
// 2. Noise. A cheap hash, value noise built on it, and fbm (five octaves of that noise added
//    together, each at double frequency and half strength). This is the "flow" in the ground.
// ---------------------------------------------------------------------------------------------
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f); // smoothstep curve, so cells blend without visible edges
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2); // the odd offsets stop octaves from lining up
    amplitude *= 0.5;
  }
  return value;
}

// Distance from p to the segment a-b. h returns where along the segment the closest point is
// (0 at a, 1 at b); the pulses use it to travel along the link.
float segment(vec2 p, vec2 a, vec2 b, out float h) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

// ---------------------------------------------------------------------------------------------
// 3. Node layout. On wide screens the cluster sits on the right, away from the headline; on
//    tall screens it drops to the bottom. Each node drifts slowly on its own and leans a little
//    toward the cursor, so the cluster feels alive without ever moving far.
// ---------------------------------------------------------------------------------------------
vec2 nodePosition(int i, float aspect, vec2 mouse, float pull, float t) {
  vec2 offsets[4] = vec2[4](vec2(-0.20, 0.15), vec2(0.17, 0.21), vec2(0.21, -0.14), vec2(-0.14, -0.19));
  float wide = smoothstep(0.9, 1.3, aspect);
  vec2 center = mix(vec2(0.0, -0.14), vec2(0.27 * aspect, 0.0), wide);
  float scale = mix(0.56, 1.0, wide);

  float fi = float(i);
  vec2 drift = 0.022 * vec2(sin(t * 0.31 + fi * 1.9), cos(t * 0.27 + fi * 2.7));
  vec2 base = center + offsets[i] * scale + drift;
  return base + (mouse - base) * 0.07 * pull;
}

vec3 nodeColor(int i) {
  if (i == 0) return SYSTEMS;
  if (i == 1) return BACKEND;
  if (i == 2) return UNIVERSITY;
  return FRONTEND;
}

void main() {
  // -------------------------------------------------------------------------------------------
  // 4. Coordinates. uv runs 0..1 across the screen (used for the text scrim). p is centered and
  //    divided by the height, so circles stay round at any aspect ratio.
  // -------------------------------------------------------------------------------------------
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / u_resolution.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y;
  vec2 mouse = (u_mouse.xy - 0.5 * u_resolution) / u_resolution.y;
  float pull = u_mouse.z;
  float t = u_time;

  // -------------------------------------------------------------------------------------------
  // 5. Ground. Domain warping: fbm is sampled at a point that fbm itself has moved, which turns
  //    plain noise into slow folds. Near the cursor the sampling point is pulled toward it, so
  //    the folds bend around the pointer.
  // -------------------------------------------------------------------------------------------
  vec2 q = p * 1.5;
  vec2 toMouse = mouse - p;
  q += toMouse * 0.35 * exp(-length(toMouse) * 3.0) * pull;
  vec2 warp = vec2(fbm(q + vec2(0.0, t * 0.035)), fbm(q + vec2(5.2, -t * 0.03)));
  float folds = fbm(q + 1.8 * warp);

  vec3 color = GROUND;
  color += mix(BACKEND, FRONTEND, warp.x) * 0.075 * smoothstep(0.35, 0.85, folds);

  // -------------------------------------------------------------------------------------------
  // 6. Links and pulses. Five links between the four nodes. Each link glows faintly along its
  //    length (1 / distance falloff), fades from one node's color to the other's, and carries a
  //    bright pulse that travels from one end to the other on its own schedule.
  // -------------------------------------------------------------------------------------------
  vec2 nodes[4];
  for (int i = 0; i < 4; i++) {
    nodes[i] = nodePosition(i, aspect, mouse, pull, t);
  }
  ivec2 links[5] = ivec2[5](ivec2(0, 1), ivec2(1, 2), ivec2(2, 3), ivec2(3, 0), ivec2(0, 2));
  for (int k = 0; k < 5; k++) {
    int a = links[k].x;
    int b = links[k].y;
    float h;
    float d = segment(p, nodes[a], nodes[b], h);
    vec3 linkColor = mix(nodeColor(a), nodeColor(b), h);
    float line = 0.0011 / (d + 0.0028);
    float head = fract(t * 0.12 + float(k) * 0.37);
    float pulse = exp(-pow((h - head) * 16.0, 2.0)) * 0.0045 / (d + 0.004);
    color += linkColor * (line * 0.55 + pulse);
  }

  // -------------------------------------------------------------------------------------------
  // 7. Nodes. A tight bright core plus a wide soft halo, and a slow breathing so the four do not
  //    pulse in sync.
  // -------------------------------------------------------------------------------------------
  for (int i = 0; i < 4; i++) {
    float r = length(p - nodes[i]);
    float breathe = 0.85 + 0.15 * sin(t * 0.9 + float(i) * 1.7);
    float core = exp(-r * r * 2200.0);
    float halo = 0.010 / (r + 0.018);
    color += nodeColor(i) * (core * 1.3 + halo * 0.55 * breathe);
  }

  // -------------------------------------------------------------------------------------------
  // 8. Readability. The headline sits on the left (top on tall screens), so that side of the
  //    picture is darkened. Contrast is part of the shader, not a box drawn behind the text.
  // -------------------------------------------------------------------------------------------
  float wide = smoothstep(0.9, 1.3, aspect);
  float scrim = mix(smoothstep(0.25, 0.95, uv.y), smoothstep(0.62, 0.0, uv.x), wide);
  color *= 1.0 - 0.6 * scrim;

  // -------------------------------------------------------------------------------------------
  // 9. Finish. A soft tone curve keeps the brightest cores from clipping to flat white, a
  //    vignette pulls the corners in, and a little moving grain stops the gradients banding.
  // -------------------------------------------------------------------------------------------
  color = 1.0 - exp(-color * 1.25);
  color *= 1.0 - 0.35 * pow(length(uv - 0.5) * 1.3, 2.5);
  color += (hash(gl_FragCoord.xy + fract(t * 7.0) * 61.0) - 0.5) * 0.03;

  outColor = vec4(color, 1.0);
}
