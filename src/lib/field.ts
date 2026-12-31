/*
 * THE FIELD — the liquid, grainy ground behind the loud parts of the site.
 *
 * One noise function read three ways:
 *   hide     ribbons with crisp and soft edges and a prism fringe, like an
 *            animal pelt seen through oil
 *   ember    the same ribbons out of focus under heavy film grain, dark
 *            enough to set pale type on
 *   cerused  the same surface drawn as contour lines, tone on tone: limed
 *            wood grain in the page's own colour. Read in PAGE coordinates,
 *            so every canvas shows its own part of one continuous board and
 *            the grain runs on from section to section
 *
 * One WebGL context serves every field on the page. It renders each visible
 * one in turn and copies it into that field's own 2D canvas, so ten fields
 * cost one shader compile, and a field off screen costs nothing.
 */

import { resolveColor } from './halftone';

export type FieldMode = 'hide' | 'ember' | 'cerused';
/** Each is a .field-tone-* class in global.css carrying five colour stops. */
export type FieldTone = 'heat' | 'ember' | 'coal' | 'violet' | 'dusk' | 'sky' | 'ground';

type RGB = [number, number, number];

const VERT = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uT, uSeed, uScale, uMode, uGrain, uTick, uFringe, uPx, uSoft;
uniform vec2 uOrigin;
uniform vec3 uC[5];

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 ramp(float x) {
  x = clamp(x, 0.0, 1.0) * 4.0;
  vec3 c = mix(uC[0], uC[1], smoothstep(0.0, 1.0, x));
  c = mix(c, uC[2], smoothstep(1.0, 2.0, x));
  c = mix(c, uC[3], smoothstep(2.0, 3.0, x));
  return mix(c, uC[4], smoothstep(3.0, 4.0, x));
}
/* A ribbon's profile. soft is how wide its shoulder is. */
float ribbon(float ph, float soft) {
  float h = 0.5 + 0.5 * sin(ph);
  return smoothstep(0.5 - soft, 0.5 + soft, h) * (0.72 + 0.28 * h);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 p = (px - 0.5 * uRes) / min(uRes.y, uRes.x * 1.4) * uScale;
  p += uSeed * vec2(3.17, 5.71);
  if (uMode > 1.5) p = (uOrigin + vec2(px.x, uRes.y - px.y) * uPx) * 0.0026;

  /* Everything flows along x, so the warp is stretched that way too. */
  vec2 a = p * vec2(0.62, 1.15);
  vec2 q = vec2(noise(a + vec2(uT * 0.6, 1.7)), noise(a + vec2(8.3, 2.8 - uT * 0.5)));
  vec2 b = a + 1.9 * (q - 0.5);
  vec2 r = vec2(noise(b * 1.25 + vec2(1.7 + uT * 0.35, 9.2)), noise(b * 1.25 + vec2(8.3, 2.8)));
  vec2 c = a + vec2(1.1, 1.7) * (r - 0.5);
  float v = noise(c * 1.1 + 4.0) + 0.35 * noise(c * 2.1 + 11.0);

  vec3 col;
  if (uMode > 1.5) {
    /* Limed grain: contour lines of the same surface, broken up by pores
       that run along it. */
    float g = v * 15.0 + 0.55 * noise(vec2(c.x * 5.0, c.y * 34.0));
    float w = 0.16 + 0.24 * noise(b * 2.3 + 3.0);
    float d = abs(fract(g) - 0.5) * 2.0;
    float line = 1.0 - smoothstep(w * 0.35, w, d);
    float pore = smoothstep(0.62, 0.86, noise(vec2(c.x * 11.0, v * 260.0)));
    float k = line * (0.45 + 0.55 * noise(c * 6.0)) + 0.35 * pore;
    col = mix(uC[0], uC[1], clamp(k, 0.0, 1.0));
  } else {
    float ph = v * 13.0 + p.y * 0.8 + uT * 0.5;
    float focus = noise(b * 0.9 + 20.0);
    float soft = uMode > 0.5 ? 0.62 : mix(0.05, uSoft, smoothstep(0.25, 0.8, focus));
    /* The prism edge: each channel reads the ribbon at a slightly different
       phase, so one side fringes red and the other blue. */
    float d = uMode > 0.5 ? 0.05 : mix(0.16, 0.34, focus) * uFringe;
    float body = 0.72 + 0.4 * noise(c * 0.8 + 30.0);
    float mr = ribbon(ph - d, soft) * body;
    float mg = ribbon(ph, soft) * body;
    float mb = ribbon(ph + d, soft) * body;
    if (uMode > 0.5) { mr *= 0.68; mg *= 0.68; mb *= 0.68; }
    col = vec3(ramp(mr).r, ramp(mg).g, ramp(mb).b);
    /* Grain lifts and drops the tone rather than laying white dust on it. */
    float n = hash(px + uTick * vec2(17.0, 59.0)) - 0.5;
    col *= 1.0 + n * uGrain;
    col += n * uGrain * 0.05;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

interface Entry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mode: FieldMode;
  scale: number;
  seed: number;
  speed: number;
  grain: number;
  fringe: number;
  soft: number;
  t: number;
  visible: boolean;
  active: boolean;
  dirty: boolean;
  colors: Float32Array;
  w: number;
  h: number;
  /** Where the canvas sits on the page, in CSS px. Grain only. */
  x: number;
  y: number;
  onPaint?: (canvas: HTMLCanvasElement) => void;
}

export interface FieldOptions {
  mode?: FieldMode;
  scale?: number;
  seed?: number;
  speed?: number;
  grain?: number;
  /** Strength of the prism edge in 'hide', 1 = full. */
  fringe?: number;
  /** How far 'hide' may drift out of focus. Low keeps every ribbon's edge
   *  sharp, which a title blended against it needs ([data-over]). */
  soft?: number;
  /** Told after every paint, for anything that shows this field again. The
   *  hero's floor reflects its sky. */
  onPaint?: (canvas: HTMLCanvasElement) => void;
}

/* The field is mostly blur, so it renders below the display's resolution and
   the budget goes to size instead. */
const MAX_PIXELS = 900_000;
/* Grain is painted once and left, so it can afford to be sharp. */
const MAX_STILL = 5_000_000;
const MAX_SIDE = 8192;
const FRAME_MS = 1000 / 30;

let glCanvas: HTMLCanvasElement | null = null;
let gl: WebGLRenderingContext | null = null;
let uni: Record<string, WebGLUniformLocation | null> = {};
let failed = false;
const entries = new Set<Entry>();
let raf = 0;
let last = 0;
let lastScroll = 0;
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;
let still = false;

function initGl(): boolean {
  if (gl) return true;
  if (failed) return false;
  glCanvas ??= document.createElement('canvas');
  const g = glCanvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  const compile = (type: number, src: string) => {
    const sh = g!.createShader(type)!;
    g!.shaderSource(sh, src);
    g!.compileShader(sh);
    if (!g!.getShaderParameter(sh, g!.COMPILE_STATUS)) {
      if (import.meta.env.DEV) console.error('field shader', g!.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  };
  const vs = g && compile(g.VERTEX_SHADER, VERT);
  const fs = g && compile(g.FRAGMENT_SHADER, FRAG);
  const prog = g?.createProgram();
  if (!g || !vs || !fs || !prog) {
    failed = true;
    return false;
  }
  g.attachShader(prog, vs);
  g.attachShader(prog, fs);
  g.linkProgram(prog);
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(prog, 'aPos');
  g.enableVertexAttribArray(loc);
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  uni = {};
  for (const n of ['uRes', 'uT', 'uSeed', 'uScale', 'uMode', 'uGrain', 'uTick', 'uFringe', 'uSoft', 'uPx', 'uOrigin', 'uC[0]']) uni[n] = g.getUniformLocation(prog, n);
  gl = g;
  return true;
}

function readColors(e: Entry) {
  const cs = getComputedStyle(e.canvas);
  const stops = [0, 1, 2, 3, 4].map((i): RGB => resolveColor(cs.getPropertyValue(`--f${i}`).trim(), [128, 100, 80]));
  e.colors = new Float32Array(stops.flat().map((v) => v / 255));
}

function measure(e: Entry) {
  const cw = e.canvas.clientWidth;
  const ch = e.canvas.clientHeight;
  if (!cw || !ch) return;
  // Grain lines are drawn at 1:1 or they shimmer; the blurry modes are not.
  const s = Math.min(1, MAX_SIDE / ch, Math.sqrt((e.mode === 'cerused' ? MAX_STILL : MAX_PIXELS) / (cw * ch)));
  const w = Math.round(cw * s);
  const h = Math.round(ch * s);
  if (w === e.w && h === e.h) return;
  e.w = e.canvas.width = w;
  e.h = e.canvas.height = h;
  e.dirty = true;
}

/** Grain has to know where on the page it is, and that moves whenever
 *  anything above it changes height. */
function locate(e: Entry) {
  if (e.mode !== 'cerused') return;
  const r = e.canvas.getBoundingClientRect();
  const x = Math.round(r.left + window.scrollX);
  const y = Math.round(r.top + window.scrollY);
  if (x === e.x && y === e.y) return;
  e.x = x;
  e.y = y;
  e.dirty = true;
}

function paint(e: Entry, now: number) {
  if (!gl || !glCanvas || !e.w || !e.h) return;
  if (glCanvas.width < e.w) glCanvas.width = e.w;
  if (glCanvas.height < e.h) glCanvas.height = e.h;
  gl.viewport(0, 0, e.w, e.h);
  gl.uniform2f(uni.uRes, e.w, e.h);
  gl.uniform1f(uni.uT, e.t);
  gl.uniform1f(uni.uSeed, e.seed);
  gl.uniform1f(uni.uScale, e.scale);
  gl.uniform1f(uni.uMode, e.mode === 'cerused' ? 2 : e.mode === 'ember' ? 1 : 0);
  gl.uniform1f(uni.uGrain, e.grain);
  gl.uniform1f(uni.uFringe, e.fringe);
  gl.uniform1f(uni.uSoft, e.soft);
  gl.uniform1f(uni.uPx, e.canvas.clientWidth / e.w);
  gl.uniform2f(uni.uOrigin, e.x, e.y);
  gl.uniform1f(uni.uTick, still ? 0 : Math.floor(now / 110) % 64);
  gl.uniform3fv(uni['uC[0]'], e.colors);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  e.ctx.drawImage(glCanvas, 0, glCanvas.height - e.h, e.w, e.h, 0, 0, e.w, e.h);
  e.dirty = false;
  e.onPaint?.(e.canvas);
}

function loop(now: number) {
  raf = 0;
  const live = [...entries].filter((e) => e.visible && e.active);
  if (!live.length) return;
  if (now - last >= FRAME_MS - 2) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Scrolling stirs it: the page's own movement is what makes it run.
    const stir = Math.min(400, Math.abs(window.scrollY - lastScroll)) * 0.00022;
    lastScroll = window.scrollY;
    for (const e of live) {
      if (e.mode !== 'cerused' && !still) {
        e.t += (dt * 0.055 + stir) * e.speed;
        paint(e, now);
      } else if (e.dirty) {
        paint(e, now);
      }
    }
  }
  // Still fields need no loop once they are painted.
  if (live.some((e) => e.dirty || (!still && e.mode !== 'cerused'))) raf = requestAnimationFrame(loop);
}

function wake() {
  if (!raf) raf = requestAnimationFrame(loop);
}

function setup() {
  if (io) return;
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const find = (t: Element) => [...entries].find((e) => e.canvas === t);
  io = new IntersectionObserver(
    (list) => {
      for (const it of list) {
        const e = find(it.target);
        if (e) e.visible = it.isIntersecting;
      }
      wake();
    },
    { rootMargin: '80px' }
  );
  ro = new ResizeObserver((list) => {
    for (const it of list) {
      const e = find(it.target);
      if (e) measure(e);
    }
    entries.forEach(locate);
    wake();
  });
  ro.observe(document.body);
  new MutationObserver(() => {
    for (const e of entries) {
      readColors(e);
      e.dirty = true;
    }
    wake();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  glCanvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    gl = null;
  });
  glCanvas?.addEventListener('webglcontextrestored', () => {
    if (!initGl()) return;
    for (const e of entries) e.dirty = true;
    wake();
  });
}

/** Paints a field into `canvas` until destroyed. Returns null without WebGL,
 *  and the canvas's own CSS background stands in. */
export function createField(canvas: HTMLCanvasElement, o: FieldOptions = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx || !initGl()) return null;
  setup();
  const mode = o.mode ?? 'hide';
  const e: Entry = {
    canvas, ctx, mode,
    scale: o.scale ?? 1.6,
    seed: o.seed ?? 1,
    speed: o.speed ?? 1,
    grain: o.grain ?? (mode === 'ember' ? 0.5 : 0.16),
    fringe: o.fringe ?? 1,
    soft: o.soft ?? 0.6,
    t: (o.seed ?? 1) * 1.3,
    visible: false, active: true, dirty: true,
    colors: new Float32Array(15), w: 0, h: 0, x: 0, y: 0,
    onPaint: o.onPaint,
  };
  readColors(e);
  entries.add(e);
  measure(e);
  locate(e);
  // An opaque canvas is black until painted, so don't wait for the loop.
  paint(e, performance.now());
  io!.observe(canvas);
  ro!.observe(canvas);
  return {
    setActive(on: boolean) {
      e.active = on;
      if (on) {
        e.dirty = true;
        wake();
      }
    },
    destroy() {
      entries.delete(e);
      io?.unobserve(canvas);
      ro?.unobserve(canvas);
    },
  };
}
