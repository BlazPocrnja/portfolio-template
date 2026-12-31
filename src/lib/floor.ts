/**
 * The hero's ground plane, drawn in SCREEN SPACE on the GPU.
 *
 * WHY THIS EXISTS, because it replaces something that looked simpler.
 *
 * The floor used to be what every other layer in the scene is: a div with a
 * CSS pattern on it, tilted into the box with `rotateX(82deg) translateZ()`
 * and left to the compositor. That works beautifully for the scenery — a
 * plate of artwork is a picture, and a picture is exactly what the
 * compositor stores. A GROUND PLANE is not a picture. It is unbounded, and
 * asking the compositor to hold one means asking it to hold a bitmap big
 * enough that its far edge falls outside the frame after perspective has
 * shrunk it. That bitmap was 9194x2873 CSS px — 26 megapixels, ~240MB of
 * texture at dpr 1.5, the largest single surface on the page by an order of
 * magnitude — and it still was not big enough: covering an ultrawide viewport
 * needs about 13000x4100, which is 53MP, and the plane's own side edges
 * walked into frame before that. The design got worse the wider the window
 * got, and so did the flickering, because every one of those tiles has to be
 * re-rasterised whenever the projection moves.
 *
 * On top of that it was resampled: a CSS 3D transform texture-maps a flat
 * raster with no mipmaps and no anisotropic filter, so every mark on the
 * plane was a bilinear guess whose sub-texel phase drifted whenever the
 * projection moved. (The cells themselves were never as small as they look —
 * measured against the REAL perspective-origin, which is the stage centre and
 * not the plane's own centre, the finest cell on screen inside the haze is
 * about 5px. An earlier note in this file claimed sub-pixel compression; that
 * was arithmetic done with the origin in the wrong place.)
 *
 * The size and the resampling are the same mistake — storing a picture of a
 * plane instead of drawing the plane — and both disappear the moment the
 * projection is inverted per pixel instead:
 *
 *   - Cost is the pixels on screen, not the pixels in the plane. One canvas
 *     the size of the hero, ~19MB at dpr 1.5, whatever the aspect ratio. An
 *     ultrawide costs ultrawide, not 53 megapixels.
 *   - The plane is genuinely infinite. There is no far edge to walk into
 *     frame, ever, at any window size.
 *   - Every pixel is computed at its own position, so nothing is resampled
 *     and nothing can drift. And because the mapping is analytic, each
 *     pixel's footprint on the plane is known in closed form: the checker is
 *     INTEGRATED over that footprint rather than point-sampled, which is
 *     exact anti-aliasing and stays exact however far the ground is pushed.
 *
 * This is the difference between a site that hangs a few pictures in a CSS
 * perspective and one that renders a world: not the amount of 3D, but
 * whether the pixels are stored or computed.
 *
 * THE MAPPING. The scene is a CSS perspective, so this has to invert CSS's
 * own projection exactly or the ground will not sit against the scenery.
 * With perspective P and perspective-origin O, CSS puts a point at depth z
 * on screen at `O + (layout - O) * P/(P - z)`. The plane's centre sits at
 * layout point C and depth Z, tilted by `tilt` about X, so a point `u` along
 * the plane from its centre (u positive toward the viewer) is at layout
 * `C.y + u*cos(tilt)` and depth `Z + u*sin(tilt)`. Solving that for u given a
 * screen row S (measured from the origin) gives everything else:
 *
 *     u = (S*B - P*dy) / (A + S*sin)      A = P*cos(tilt), B = P - Z, dy = C.y - O.y
 *     k = P / (B - u*sin)                 the row's scale
 *     du/dS = (B*A + P*dy*sin) / (A + S*sin)^2
 *
 * `A + S*sin == 0` is the vanishing line: above it there is no ground, which
 * is the one branch this shader discards.
 *
 * THE REFLECTION. The ground is polished, and it is cheap because of all the
 * above: every pixel already knows its own point on the plane, so the line of
 * sight can be bounced off it exactly. The bounced ray is followed to the
 * plates that stand in the room (flat, upright, at one depth, so one division
 * each) and then out to the sky. Nothing in the scene is drawn twice. What the
 * floor holds is a small copy of the sky and one small copy of each plate,
 * and their mipmaps are the blur.
 */

import { resolveColor } from './halftone';

export interface FloorCamera {
  /** perspective-origin, in the canvas's own CSS px */
  ox: number;
  oy: number;
  /** the plane centre's LAYOUT position (pre-projection), same space */
  cx: number;
  cy: number;
}

export interface FloorOptions {
  perspective: number;
  /** plane centre depth; negative is into the screen */
  z: number;
  tiltDeg: number;
  /** checker cell pitch on the plane, in layout px */
  tileW: number;
  tileD: number;
  /** The retired element's height. Nothing is this tall any more, but the
   *  distance haze was tuned as percentages of it, so it stays the unit
   *  those three numbers are expressed in and the fade is unchanged. */
  planeH: number;
}

/** A plate the floor can see. Layout px, in the canvas's own space. */
export interface MirrorPlate {
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Row its feet are on, 0..1 down the plate. Set, the plate is taken to
   *  stand on whatever tile its feet are drawn over, so it meets its own
   *  reflection. Unset, it hangs in the air at its true depth. */
  foot?: number;
  /** Idle bob, as a fraction of its height. Read as the floor is drawn. */
  bob?: () => number;
}

/* Plates in the order they stack, back to front. Four samplers in the shader. */
const MAX_PLATES = 4;
const SKY_W = 512;
const SKY_H = 256;

const VERT = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `precision highp float;
uniform vec2 uOrigin;
uniform vec2 uCentre;
uniform float uP, uB, uA, uSin;
uniform float uDpr, uCanvasH;
uniform vec2 uTile;
uniform float uFlow, uHalfH;
uniform vec3 uLight, uInk;
uniform vec2 uView, uPan;
uniform float uShine;
uniform sampler2D uSky, uTex0, uTex1, uTex2, uTex3;
uniform vec4 uBox[4];      // centre from the origin, and size
uniform vec2 uFig[4];      // depth, strength
uniform vec4 uLampBox;
uniform vec2 uLampFig;
uniform vec3 uLampIn, uLampOut, uInvert;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/* Where the bounced ray crosses an upright plate. xy is the place on the
   plate, 0..1; z is how far the ray went, negative when it never gets there. */
vec3 meet(vec3 from, vec3 ray, vec4 box, float z) {
  float t = (z - from.z) / ray.z;
  return vec3((from.xy + t * ray.xy - box.xy) / box.zw + 0.5, t * length(ray));
}
/* A figure turns over what is behind it, in the mirror as in the room. */
vec3 turn(vec3 col, sampler2D tex, vec3 at, float strength) {
  vec2 e = smoothstep(vec2(0.0), vec2(0.01), at.xy) * smoothstep(vec2(0.0), vec2(0.01), 1.0 - at.xy);
  float a = texture2D(tex, at.xy, clamp(at.z * 0.0014, 0.0, 1.4)).a;
  a *= e.x * e.y * step(0.0, at.z) * strength;
  return mix(col, abs(col - uInvert), a);
}

/* Integral from 0 to x of a half-duty square wave of period T: the exact
   area of "dark" in [0, x]. Two of these differenced give the fraction of
   any interval that is dark, which is a box filter over the pattern — the
   whole anti-aliasing story in three lines. */
float wave(float x, float T) {
  float h = T * 0.5;
  float n = floor(x / T);
  return n * h + min(x - n * T, h);
}
/* Coverage over [p, p+w]. Once a pixel spans a whole period the answer is
   flat 0.5 by definition, which is also what keeps the far field out of the
   precision hole where u and the column coordinate both run away. */
float cov(float p, float w, float T) {
  if (w >= T) return 0.5;
  return (wave(p + w, T) - wave(p, T)) / w;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvasH - gl_FragCoord.y) / uDpr;
  float S = px.y - uOrigin.y;
  float den = uA + S * uSin;
  if (den <= 0.0) discard;                  // at or above the vanishing line
  float dy = uCentre.y - uOrigin.y;
  float u = (S * uB - uP * dy) / den;

  /* Haze first, so the rows past it never reach the arithmetic below —
     that is where k collapses and the column coordinate goes to infinity. */
  float t = 0.5 - u / (uHalfH * 2.0);       // 0 at the near edge .. 1 at the far
  // The retired mask's own stops, and linear like it was: 0% -> 9% in,
  // held to 58%, out by 88%.
  float alpha = clamp(t / 0.09, 0.0, 1.0) * clamp((0.88 - t) / 0.30, 0.0, 1.0);
  if (alpha <= 0.002) discard;

  float k = uP / (uB - u * uSin);
  if (k <= 0.0) discard;                    // rows behind the eye
  float a = (px.x - uOrigin.x) / k - (uCentre.x - uOrigin.x);

  // this pixel's own footprint on the plane, along each axis
  float du = (uB * uA + uP * dy * uSin) / (den * den * uDpr);
  /* Columns lean, more so toward the sides, so a pixel crosses them on its way
     down as well as across. Counting only the way across left stair-steps. */
  float da = length(vec2(1.0 / (k * uDpr), (px.x - uOrigin.x) * uSin * du / uP));

  float cd = cov(u - uFlow + uHalfH, du, uTile.y);
  float cw = cov(a - 0.5 * da, da, uTile.x);
  float tone = cw + cd - 2.0 * cw * cd;     // XOR, and exact for a box filter

  vec3 col = mix(uLight, uInk, tone);

  if (uShine > 0.0) {
    vec3 from = vec3((px - uOrigin) / k, uP - uB + u * uSin);
    /* Laid by hand: no two tiles are quite level, so the reflection breaks a
       little from one to the next. Gone in the distance, where a tile is too
       few pixels to carry it. */
    vec2 cell = vec2(a, u - uFlow + uHalfH) / (uTile * 0.5);
    vec2 id = floor(cell);
    float level = 1.0 - smoothstep(0.04, 0.2, du / uTile.y);
    vec2 lean = (vec2(hash(id), hash(id + 31.7)) - 0.5) * vec2(0.05, 0.03) * level;
    vec3 ray = vec3(px.x - uOrigin.x + 2.0 * den * lean.x,
                    S - 2.0 * den * (uSin + lean.y),
                    -uP + 2.0 * den * uA / uP);

    // The sky is painted on the frame, so it is met where the ray points.
    vec2 sky = uOrigin + uP * ray.xy / -ray.z + uPan;
    vec3 refl = texture2D(uSky, sky / uView, 1.0).rgb;

    vec3 lamp = meet(from, ray, uLampBox, uLampFig.x);
    float r = length(lamp.xy - vec2(0.5, 0.48)) / 0.35;
    refl = mix(refl, mix(uLampIn, uLampOut, min(r, 1.0)),
               0.96 * (1.0 - smoothstep(0.15, 1.0, r)) * step(0.0, lamp.z) * uLampFig.y);

    refl = turn(refl, uTex0, meet(from, ray, uBox[0], uFig[0].x), uFig[0].y);
    refl = turn(refl, uTex1, meet(from, ray, uBox[1], uFig[1].x), uFig[1].y);
    refl = turn(refl, uTex2, meet(from, ray, uBox[2], uFig[2].x), uFig[2].y);
    refl = turn(refl, uTex3, meet(from, ray, uBox[3], uFig[3].x), uFig[3].y);

    /* Polish: strongest at a glancing angle, far off, and least underfoot. The
       joint between two tiles is matt, a pixel wide, which also hides the step
       from one tile's lean to the next. */
    float glance = 1.0 - den / length(vec3(px - uOrigin, uP));
    vec2 edge = (0.5 - abs(cell - id - 0.5)) * uTile * 0.5 / vec2(da, du);
    float joint = mix(1.0, clamp(min(edge.x, edge.y), 0.0, 1.0), level);
    /* Dark stone mirrors, pale stone hardly does. It is what keeps the checker
       a checker, and the figures' legs, which invert it, off a mid grey. */
    vec3 lum = vec3(0.3, 0.59, 0.11);
    float pale = dot(uInk, lum) > dot(uLight, lum) ? tone : 1.0 - tone;
    col = mix(col, refl * 0.88, uShine * (1.0 - 0.65 * pale) * joint * (0.5 + 0.5 * glance * glance * glance));
  }

  gl_FragColor = vec4(col * alpha, alpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function createFloor(canvas: HTMLCanvasElement, options: FloorOptions) {
  const { perspective: P, z: Z, tiltDeg, planeH } = options;
  const B = P - Z;
  let A = 0;
  let sin = 1;
  function lay(deg: number) {
    const tilt = (deg * Math.PI) / 180;
    A = P * Math.cos(tilt);
    sin = Math.sin(tilt);
  }
  lay(tiltDeg);

  let gl: WebGLRenderingContext | null = null;
  let prog: WebGLProgram | null = null;
  let uni: Record<string, WebGLUniformLocation | null> = {};
  let lost = false;

  let camera: FloorCamera = { ox: 0, oy: 0, cx: 0, cy: 0 };
  let tile = { w: options.tileW, d: options.tileD };
  let halfH = planeH / 2;
  let flow = 0;
  let light: [number, number, number] = [10, 10, 10];
  let ink: [number, number, number] = [80, 80, 80];
  let dpr = 1;
  let bw = 0;
  let bh = 0;
  let raf = 0;

  /* The mirror's own state. Without a sky there is nothing to reflect and the
     floor is drawn dull, as it was. */
  let sky: HTMLCanvasElement | null = null;
  let skyDirty = false;
  let skyTex: WebGLTexture | null = null;
  const skyCopy = document.createElement('canvas');
  skyCopy.width = SKY_W;
  skyCopy.height = SKY_H;
  const skyCtx = skyCopy.getContext('2d', { alpha: false });
  let shine = 0;
  let invert: [number, number, number] = [240, 220, 196];
  let lampIn: [number, number, number] = [0, 0, 0];
  let lampOut: [number, number, number] = [0, 0, 0];
  let pan = { x: 0, y: 0 };
  let lamp = { cx: 0, cy: 0, w: 1, h: 1, z: Z, op: 0 };
  interface Plate extends MirrorPlate {
    img: HTMLImageElement;
    cut: HTMLCanvasElement;
    cols: number;
    rows: number;
    frame: number;
    dirty: boolean;
    tex: WebGLTexture | null;
    z: number;
    op: number;
    /** Held down until the plate has made its entrance. */
    seen: number;
  }
  const plates: Plate[] = [];
  const box = new Float32Array(MAX_PLATES * 4);
  const fig = new Float32Array(MAX_PLATES * 2);

  function texture(unit: number, wrap: number) {
    const t = gl!.createTexture();
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, wrap);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, wrap);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    // Something to sample until the real picture lands.
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, 1, 1, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, new Uint8Array(4));
    gl!.generateMipmap(gl!.TEXTURE_2D);
    return t;
  }
  function upload(unit: number, tex: WebGLTexture | null, from: HTMLCanvasElement) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, from);
    gl!.generateMipmap(gl!.TEXTURE_2D);
  }

  /* Small copies go to the card only when what they show has changed: the sky
     as often as it repaints, a plate when the scroll turns its page. */
  function refresh() {
    if (!shine) return;
    if (sky && skyDirty && skyCtx && sky.width) {
      skyDirty = false;
      skyCtx.drawImage(sky, 0, 0, SKY_W, SKY_H);
      upload(0, skyTex, skyCopy);
    }
    plates.forEach((p, i) => {
      if (!p.dirty || !p.img.naturalWidth) return;
      p.dirty = false;
      const c = p.cut.getContext('2d');
      if (!c) return;
      const sw = p.img.naturalWidth / p.cols;
      const sh = p.img.naturalHeight / p.rows;
      c.clearRect(0, 0, p.cut.width, p.cut.height);
      c.drawImage(p.img, (p.frame % p.cols) * sw, Math.floor(p.frame / p.cols) * sh, sw, sh, 0, 0, p.cut.width, p.cut.height);
      upload(i + 1, p.tex, p.cut);
    });
  }

  /** Where the mirror should take a plate to be, from where it is drawn. */
  function place(p: Plate, i: number) {
    const lift = (p.bob?.() ?? 0) * p.h;
    let x = p.cx - camera.ox;
    let y = p.cy - camera.oy;
    let z = p.z;
    let s = 1;
    if (p.foot !== undefined) {
      /* Slide it along the line of sight, keeping its size on screen, until
         its feet touch the ground. The sum is the shader's own, for one row. */
      const k = P / (P - z);
      const S = (y + (p.foot - 0.5) * p.h) * k;
      const den = A + S * sin;
      if (den > 1) {
        const u = (S * B - P * (camera.cy - camera.oy)) / den;
        z = Math.min(Z + u * sin, P - 20);
        s = (k * (P - z)) / P;
        x *= s;
        y *= s;
      }
    }
    box.set([x, y + lift * s, p.w * s, p.h * s], i * 4);
    fig.set([z, p.op * p.seen], i * 2);
  }

  function init() {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      // The shader writes premultiplied colour, which is what the compositor
      // wants and what keeps the haze from fringing.
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    }) as WebGLRenderingContext | null;
    if (!gl) return false;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);

    /* One triangle that covers the clip cube, not two for a quad: fewer
       vertices, no seam down the diagonal, and every fragment is shaded
       exactly once. */
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    uni = {};
    for (const n of ['uOrigin', 'uCentre', 'uP', 'uB', 'uA', 'uSin', 'uDpr', 'uCanvasH', 'uTile', 'uFlow', 'uHalfH', 'uLight', 'uInk', 'uView', 'uPan', 'uShine', 'uSky', 'uTex0', 'uTex1', 'uTex2', 'uTex3', 'uBox[0]', 'uFig[0]', 'uLampBox', 'uLampFig', 'uLampIn', 'uLampOut', 'uInvert']) {
      uni[n] = gl.getUniformLocation(prog, n);
    }
    gl.uniform1f(uni.uP, P);
    gl.uniform1f(uni.uB, B);
    gl.uniform1i(uni.uSky, 0);
    // The sky is only as big as the frame; past its edge it folds back.
    skyTex = texture(0, gl.MIRRORED_REPEAT);
    skyDirty = true;
    for (let i = 0; i < MAX_PLATES; i++) {
      gl.uniform1i(uni[`uTex${i}`], i + 1);
      const t = texture(i + 1, gl.CLAMP_TO_EDGE);
      if (plates[i]) {
        plates[i].tex = t;
        plates[i].dirty = true;
      }
      spare[i] = t;
    }
    return true;
  }

  const spare: (WebGLTexture | null)[] = [];
  const ok = init();

  function readColors() {
    const cs = getComputedStyle(canvas);
    light = resolveColor(cs.color, light);
    ink = resolveColor(cs.getPropertyValue('--floor-ink').trim(), ink);
    invert = resolveColor(cs.getPropertyValue('--invert-ink').trim(), invert);
    lampIn = resolveColor(`rgb(${cs.getPropertyValue('--lamp-1').trim()})`, lampIn);
    lampOut = resolveColor(`rgb(${cs.getPropertyValue('--lamp-4').trim()})`, lampOut);
    shine = Number(cs.getPropertyValue('--floor-shine')) || 0;
    schedule();
  }

  /** Sizes the backing store to the box, at the display's own resolution —
   *  the whole point of this renderer is that those are now the same number
   *  of pixels, so there is nothing to scale and nothing to resample. */
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = Math.round(w * dpr);
    const nh = Math.round(h * dpr);
    if (nw === bw && nh === bh) return;
    bw = nw;
    bh = nh;
    canvas.width = bw;
    canvas.height = bh;
    gl?.viewport(0, 0, bw, bh);
    schedule();
  }

  function draw() {
    raf = 0;
    if (!gl || !prog || lost || !bw || !bh) return;
    gl.uniform2f(uni.uOrigin, camera.ox, camera.oy);
    gl.uniform2f(uni.uCentre, camera.cx, camera.cy);
    gl.uniform1f(uni.uA, A);
    gl.uniform1f(uni.uSin, sin);
    gl.uniform1f(uni.uDpr, dpr);
    gl.uniform1f(uni.uCanvasH, bh);
    gl.uniform2f(uni.uTile, tile.w, tile.d);
    gl.uniform1f(uni.uFlow, flow);
    gl.uniform1f(uni.uHalfH, halfH);
    gl.uniform3f(uni.uLight, light[0] / 255, light[1] / 255, light[2] / 255);
    gl.uniform3f(uni.uInk, ink[0] / 255, ink[1] / 255, ink[2] / 255);
    refresh();
    gl.uniform1f(uni.uShine, sky ? shine : 0);
    if (sky && shine) {
      plates.forEach(place);
      gl.uniform2f(uni.uView, bw / dpr, bh / dpr);
      gl.uniform2f(uni.uPan, pan.x, pan.y);
      gl.uniform4fv(uni['uBox[0]'], box);
      gl.uniform2fv(uni['uFig[0]'], fig);
      gl.uniform4f(uni.uLampBox, lamp.cx - camera.ox, lamp.cy - camera.oy, lamp.w, lamp.h);
      gl.uniform2f(uni.uLampFig, lamp.z, lamp.op);
      gl.uniform3f(uni.uInvert, invert[0] / 255, invert[1] / 255, invert[2] / 255);
      gl.uniform3f(uni.uLampIn, lampIn[0] / 255, lampIn[1] / 255, lampIn[2] / 255);
      gl.uniform3f(uni.uLampOut, lampOut[0] / 255, lampOut[1] / 255, lampOut[2] / 255);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* Coalesced to a frame. The scroll and the pointer parallax both push new
     state, often in the same tick, and there is no point drawing twice for
     one paint. */
  function schedule() {
    if (!raf && ok && !lost) raf = requestAnimationFrame(draw);
  }

  function onLost(e: Event) {
    e.preventDefault();
    lost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function onRestored() {
    lost = false;
    if (init()) {
      bw = bh = 0;
      resize();
      readColors();
    }
  }
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const themeObserver = new MutationObserver(readColors);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  box.fill(1);
  if (ok) {
    readColors();
    resize();
  }

  return {
    supported: ok,
    resize,
    /** Plane geometry that depends on the stage size, so it moves on resize. */
    setPlane(next: { tileW: number; tileD: number; planeH: number; tiltDeg: number }) {
      lay(next.tiltDeg);
      tile = { w: next.tileW, d: next.tileD };
      halfH = next.planeH / 2;
      schedule();
    },
    setCamera(next: FloorCamera) {
      if (next.ox === camera.ox && next.oy === camera.oy && next.cx === camera.cx && next.cy === camera.cy) return;
      camera = next;
      schedule();
    },
    setFlow(next: number) {
      if (next === flow) return;
      flow = next;
      schedule();
    },
    /** The sky over it, handed on each time that repaints. */
    setSky(canvas: HTMLCanvasElement) {
      sky = canvas;
      skyDirty = true;
      schedule();
    },
    /** How far the scene has been panned off the sky behind it. */
    setPan(x: number, y: number) {
      pan = { x, y };
      schedule();
    },
    setLamp(next: Partial<typeof lamp>) {
      lamp = { ...lamp, ...next };
      schedule();
    },
    /** Adds a plate to the reflection, back to front, and returns its handle.
     *  size is the small copy's, powers of two. */
    addPlate(src: string, size: [number, number], frames = 1, cols = 1) {
      const cut = document.createElement('canvas');
      cut.width = size[0];
      cut.height = size[1];
      const img = new Image();
      const p: Plate = {
        img, cut, cols, rows: Math.ceil(frames / cols), frame: 0, dirty: false,
        tex: spare[plates.length] ?? null,
        cx: 0, cy: 0, w: 1, h: 1, z: Z, op: 0, seen: 1,
      };
      if (plates.length < MAX_PLATES) plates.push(p);
      img.onload = () => {
        p.dirty = true;
        schedule();
      };
      img.src = src;
      return {
        set(next: Partial<MirrorPlate & { z: number; op: number; seen: number }>) {
          Object.assign(p, next);
          schedule();
        },
        setFrame(frame: number) {
          if (frame === p.frame) return;
          p.frame = frame;
          p.dirty = true;
          schedule();
        },
      };
    },
    destroy() {
      for (const p of plates) p.img.onload = null;
      if (raf) cancelAnimationFrame(raf);
      themeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
      prog = null;
    },
  };
}
