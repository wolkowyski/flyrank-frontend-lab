import "./hero.css";
import fragmentSource from "./hero.frag?raw";
import { capPixelRatio, ease, shouldAnimate, STILL_FRAME_TIME } from "./frame";

// A single triangle that covers the screen. Cheaper than two triangles and has no diagonal seam.
const vertexSource = `#version 300 es
in vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }`;

const heroCanvas = document.querySelector<HTMLCanvasElement>("#shader");
const root = document.documentElement;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create a shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader did not compile.");
  }
  return shader;
}

/** Everything the graphics card holds. Built again from scratch if the card drops it. */
function setUp(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader program did not link.");
  }
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  return {
    time: gl.getUniformLocation(program, "u_time"),
    resolution: gl.getUniformLocation(program, "u_resolution"),
    mouse: gl.getUniformLocation(program, "u_mouse"),
  };
}

function start(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!context) throw new Error("WebGL2 is not available.");
  const gl = context;
  let uniforms = setUp(gl);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = {
    time: 0,
    last: 0,
    frame: 0,
    onScreen: true,
    lost: false,
    // Both in fractions of the canvas, origin bottom-left, so a resize keeps them in place.
    pointer: null as { x: number; y: number } | null, // where the real pointer is
    lean: { x: 0, y: 0, pull: 0 }, // what the shader sees, eased toward the pointer
  };

  function resize() {
    const ratio = capPixelRatio(window.devicePixelRatio);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  function draw() {
    resize();
    const { x, y, pull } = state.lean;
    const still = reducedMotion.matches; // one fixed frame: same palette and layout, no motion
    gl.uniform1f(uniforms.time, still ? STILL_FRAME_TIME : state.time);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform3f(uniforms.mouse, x * canvas.width, y * canvas.height, still ? 0 : pull);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now: number) {
    const dt = state.last ? Math.min((now - state.last) / 1000, 0.1) : 0;
    state.last = now;
    state.time += dt;
    const { lean, pointer } = state;
    if (pointer) {
      lean.x = ease(lean.x, pointer.x, dt);
      lean.y = ease(lean.y, pointer.y, dt);
      lean.pull = ease(lean.pull, 1, dt);
    }
    draw();
    state.frame = requestAnimationFrame(tick);
  }

  // Start or stop the loop whenever visibility, scroll position or the motion setting change.
  function update() {
    const animate =
      !state.lost &&
      shouldAnimate({
        pageHidden: document.hidden,
        onScreen: state.onScreen,
        reducedMotion: reducedMotion.matches,
      });
    if (animate && !state.frame) {
      state.last = 0;
      state.frame = requestAnimationFrame(tick);
    } else if (!animate && state.frame) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    }
    if (state.lost) {
      root.dataset.shader = "fallback";
      return;
    }
    root.dataset.shader = animate ? "running" : reducedMotion.matches ? "still" : "paused";
    if (reducedMotion.matches) draw();
  }

  window.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const pointer = { x: (event.clientX - rect.left) / rect.width, y: (rect.bottom - event.clientY) / rect.height };
    // The first time, the pull grows from zero where the pointer is; later the point itself travels.
    if (!state.pointer) Object.assign(state.lean, pointer);
    state.pointer = pointer;
  });
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
  new IntersectionObserver(([entry]) => {
    state.onScreen = entry?.isIntersecting ?? true;
    update();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (!state.frame && !state.lost) draw();
  }).observe(canvas);

  // The system can take the graphics card away (a driver update, a phone short of memory). The
  // gradient behind shows meanwhile, and the picture comes back when the card does.
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    state.lost = true;
    update();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    uniforms = setUp(gl);
    state.lost = false;
    update();
  });

  update();
}

if (heroCanvas) {
  try {
    start(heroCanvas);
  } catch (error) {
    // No WebGL2 or a driver that rejects the shader: the CSS gradient behind the canvas stays.
    root.dataset.shader = "fallback";
    console.warn("Hero shader disabled:", error);
  }
}
