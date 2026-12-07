import "../src/tokens.css";
import "./hero.css";
import fragmentSource from "./hero.frag?raw";
import { capPixelRatio, shouldAnimate, smoothToward, STILL_FRAME_TIME, type Point } from "./frame";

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

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) throw new Error("WebGL2 is not available.");

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader program did not link.");
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, "u_time");
  const uResolution = gl.getUniformLocation(program, "u_resolution");
  const uMouse = gl.getUniformLocation(program, "u_mouse");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = {
    time: 0,
    last: 0,
    frame: 0,
    onScreen: true,
    pointer: null as Point | null, // real pointer in canvas pixels
    lean: null as Point | null, // what the shader sees, eased toward the pointer
  };

  function resize() {
    const ratio = capPixelRatio(window.devicePixelRatio);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    }
  }

  function draw(time: number, mouse: Point | null) {
    resize();
    gl!.uniform1f(uTime, time);
    gl!.uniform2f(uResolution, canvas.width, canvas.height);
    gl!.uniform2f(uMouse, mouse ? mouse.x : -1, mouse ? mouse.y : -1);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  function tick(now: number) {
    const dt = state.last ? Math.min((now - state.last) / 1000, 0.1) : 0;
    state.last = now;
    state.time += dt;
    if (state.pointer) {
      state.lean = state.lean ? smoothToward(state.lean, state.pointer, dt) : state.pointer;
    }
    draw(state.time, state.lean);
    state.frame = requestAnimationFrame(tick);
  }

  // Start or stop the loop whenever visibility, scroll position or the motion setting change.
  function update() {
    const animate = shouldAnimate({
      pageHidden: document.hidden,
      onScreen: state.onScreen,
      reducedMotion: reducedMotion.matches,
    });
    root.dataset.shader = animate ? "running" : reducedMotion.matches ? "still" : "paused";
    if (animate && !state.frame) {
      state.last = 0;
      state.frame = requestAnimationFrame(tick);
    } else if (!animate && state.frame) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    }
    if (reducedMotion.matches) {
      draw(STILL_FRAME_TIME, null); // one fixed frame: same palette and layout, no motion
    }
  }

  window.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    state.pointer = { x: (event.clientX - rect.left) * ratio, y: (rect.bottom - event.clientY) * ratio };
  });
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
  new IntersectionObserver(([entry]) => {
    state.onScreen = entry?.isIntersecting ?? true;
    update();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (!state.frame) draw(reducedMotion.matches ? STILL_FRAME_TIME : state.time, state.lean);
  }).observe(canvas);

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
