/* ---- the card frame ------------------------------------------------------
 *
 * The hero's proscenium, drawn as a tarot card's border: a thick outer rule
 * and a hairline inner rule on all four sides, a dogtooth band of cross-
 * stitches down each side, a star in each corner cartouche, and a break in
 * the top rules for the card's numeral (which is HTML, not drawn here).
 *
 * Why canvas, and why device pixels. The frame used to be an SVG mask tile
 * repeated down a rail whose width came from 5.2vw and whose tile height came
 * from dividing the screen by a whole number of teeth: neither was a whole
 * pixel, so every repeat landed on a different sub-pixel phase and the same
 * tooth edge rendered crisp on one tooth and smeared over three pixels on
 * the next. Here every measurement is an integer count of DEVICE pixels,
 * the rails themselves are snapped to device pixels by the caller, and a
 * canvas backing store maps 1:1 onto them — so tooth 1 and tooth 14 are the
 * same pixels, at 1x, 2x, 3x and the fractional Windows scales alike.
 *
 * The stitch vocabulary is the site's own (see THE PATCH RULE in
 * lib/halftone.ts and the sky glyphs in Hero.tsx): × in the body of a tooth,
 * a single diagonal along its cut edge — a half-stitch, as a sampler would
 * finish a slope — so the hypotenuses still join into one continuous zigzag
 * thread down the band. That thread is the brightest thing in the frame:
 * the box is a LIGHTBOX, and a laser-cut edge is where the light gets out.
 *
 * Depth is tonal only (the Flat-by-Default Rule): the band is lit by the
 * same candle the scene is, brightest at the glow's height and falling off
 * toward the corners. A static tone ramp, not a cursor-driven one.
 */

export type Rgb = readonly [number, number, number];

export interface FrameInk {
  bg: Rgb;
  fg: Rgb;
  light: boolean;
}

/** Every length in DEVICE pixels, every one an integer. */
export interface FrameGeom {
  dpr: number;
  /** stroke unit: one CSS pixel, rounded to whole device pixels */
  u: number;
  rail: number; // side band width — the rail's inner edge is x = rail
  bar: number; // top/bottom band height — the bar's inner edge is y = bar
  margin: number; // paper between the screen edge and the thick rule
  thick: number;
  hair: number;
  gap: number;
  band: number; // stitch band width
  bandX: number; // stitch band's outer x
  cell: number; // one stitch, square
  k: number; // stitches along a tooth's leg
  thread: number; // weight of the cut-edge thread
}

/** Where the candle sits, as a fraction of the hero's height — the same
 *  44% the finale wash and the glow are centred on. */
const GLOW_Y = 0.44;

export function frameGeom(railCss: number, dpr: number): FrameGeom {
  const d = (css: number, min = 1) => Math.max(min, Math.round(css * dpr));
  const u = Math.max(1, Math.round(dpr));
  const rail = Math.round(railCss * dpr);
  const margin = d(railCss * 0.09, 2);
  const thick = Math.max(2 * u, d(railCss * 0.04));
  const gap = Math.max(3 * u, d(railCss * 0.07));
  const hair = u;
  const bandX = margin + thick + gap;
  const band = rail - bandX - gap - hair;
  // A stitch is ~6-7 CSS px, sized in an ODD number of whole stroke units
  // so the × has a single-pixel heart; then as many whole stitches as fit
  // across the band.
  const cell = u * (Math.max(5, Math.round((6 * dpr) / u)) | 1);
  const k = Math.max(3, Math.floor(band / cell));
  // The thread doubles up on the wide rails, where one stroke reads as a
  // scratch rather than the edge of a tooth.
  const thread = railCss >= 60 ? 2 * u : u;
  // Deep enough for the numeral to sit in its own box rather than on the rule.
  const bar = Math.round(railCss * 0.4 * dpr);
  return { dpr, u, rail, bar, margin, thick, hair, gap, band, bandX, cell, k, thread };
}

const mix = (ink: FrameInk, t: number) => {
  const c = ink.bg.map((b, i) => Math.round(b + (ink.fg[i] - b) * t));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
};

/** Tone ramps: [at the corners, at the glow]. Light theme runs denser,
 *  because ink on paper needs more of itself to read than light on black. */
function tones(ink: FrameInk) {
  // plate: the tooth's body, a tonal shift under the stitches so a tooth
  // keeps its silhouette at a glance instead of dissolving into mesh.
  return ink.light
    ? { plate: [0.07, 0.15], fill: [0.4, 0.66], thread: [0.62, 0.95], thick: 0.78, hair: 0.42, star: 0.85 }
    : { plate: [0.09, 0.19], fill: [0.32, 0.64], thread: [0.55, 1], thick: 0.62, hair: 0.36, star: 0.9 };
}

const lit = (y: number, h: number) => {
  const z = (y / h - GLOW_Y) / 0.34;
  return Math.exp(-z * z);
};
const lerp = (a: readonly number[], t: number) => a[0] + (a[1] - a[0]) * t;

/** The sky's asterisk (Hero.tsx SPARK_GLYPHS[0]): diagonals + centre cross
 *  of a 5x5 grid. */
const STAR: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < 5; i++) out.push([i, i], [i, 4 - i], [2, i], [i, 2]);
  return out;
})();

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, box: number, u: number) {
  const unit = Math.max(u, Math.floor((box * 0.42) / 5 / u) * u);
  const x0 = Math.round(cx - (unit * 5) / 2);
  const y0 = Math.round(cy - (unit * 5) / 2);
  for (const [x, y] of STAR) ctx.fillRect(x0 + x * unit, y0 + y * unit, unit, unit);
}

/**
 * One side rail, full height. Drawn as the LEFT rail; the right one is the
 * same drawing mirrored in the canvas's own transform, which keeps every
 * coordinate an integer (a CSS scaleX(-1) on a fractionally placed element
 * is what made the old right rail blur where the left one didn't).
 */
export function drawRail(canvas: HTMLCanvasElement, side: 'left' | 'right', g: FrameGeom, h: number, ink: FrameInk) {
  const W = g.rail;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const t = tones(ink);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, h);
  if (side === 'right') ctx.setTransform(-1, 0, 0, 1, W, 0);

  // Thick outer rule: the vertical, plus the stubs that turn the corners
  // into the top and bottom bars.
  ctx.fillStyle = mix(ink, t.thick);
  ctx.fillRect(g.margin, g.margin, g.thick, h - 2 * g.margin);
  ctx.fillRect(g.margin, g.margin, W - g.margin, g.thick);
  ctx.fillRect(g.margin, h - g.margin - g.thick, W - g.margin, g.thick);

  // Corner cartouches, hung from the top (and bottom) hairline. Square,
  // spanning the stitch band and the inner gap.
  const hy = g.bar - g.hair; // y of the bars' hairline
  const side_ = W - g.hair - g.bandX; // cartouche side
  ctx.fillStyle = mix(ink, t.hair);
  // inner hairline, between the two hairline corners
  ctx.fillRect(W - g.hair, hy, g.hair, h - 2 * hy);
  for (const flip of [false, true]) {
    const y = (v: number, len: number) => (flip ? h - v - len : v);
    ctx.fillStyle = mix(ink, t.hair);
    ctx.fillRect(g.bandX, y(hy, g.hair), W - g.bandX, g.hair); // top edge (the bar's hairline, carried in)
    ctx.fillRect(g.bandX, y(hy, side_ + g.hair), g.hair, side_ + g.hair); // outer edge
    ctx.fillRect(g.bandX, y(hy + side_, g.hair), W - g.bandX, g.hair); // bottom edge
    ctx.fillStyle = mix(ink, t.star);
    const cy = flip ? h - hy - side_ / 2 : hy + side_ / 2;
    drawStar(ctx, g.bandX + side_ / 2, cy, side_, g.u);
  }

  // The stitch band, between the cartouches. Whole teeth only; what is left
  // over is split evenly above and below as plain paper.
  const top = hy + side_ + g.hair + g.gap;
  const len = h - 2 * top;
  const tooth = g.k * g.cell;
  const n = Math.max(0, Math.floor(len / tooth));
  const y0 = top + Math.floor((len - n * tooth) / 2);
  const x0 = g.bandX + Math.floor((g.band - tooth) / 2);
  const s = g.u; // stroke
  const cg = g.cell / s; // stitch grid, in strokes

  const extra = g.thread > s; // a second stroke on the thread, toward the tooth's body
  for (let i = 0; i < n; i++) {
    const ty = y0 + i * tooth;
    // Even teeth: right angle at the bottom-outer corner, cut edge "\",
    // body to its left. Odd teeth: right angle at the bottom-inner corner,
    // cut edge "/", body to its right.
    const even = i % 2 === 0;
    for (let cy = 0; cy < g.k; cy++) {
      const py = ty + cy * g.cell;
      const l = lit(py + g.cell / 2, h);
      const plate = mix(ink, lerp(t.plate, l));
      const fill = mix(ink, lerp(t.fill, l));
      const thread = mix(ink, lerp(t.thread, l));
      for (let cx = 0; cx < g.k; cx++) {
        const px = x0 + cx * g.cell;
        const edge = even ? cy - cx : cx - (g.k - 1 - cy);
        if (edge < 0) continue;
        if (edge === 0) {
          // The cut: the body's staircase up to the diagonal, then the
          // thread along it.
          ctx.fillStyle = plate;
          for (let j = 0; j < cg; j++) {
            ctx.fillRect(even ? px : px + (cg - 1 - j) * s, py + j * s, (j + 1) * s, s);
          }
          ctx.fillStyle = thread;
          for (let j = 0; j < cg; j++) {
            const jx = even ? j : cg - 1 - j;
            ctx.fillRect(px + jx * s, py + j * s, s, s);
            if (extra && (even ? jx > 0 : jx < cg - 1)) ctx.fillRect(px + (even ? jx - 1 : jx + 1) * s, py + j * s, s, s);
          }
        } else {
          ctx.fillStyle = plate;
          ctx.fillRect(px, py, g.cell, g.cell);
          // A full cross, corner to corner: neighbouring stitches meet at
          // their tips, so the body reads as one woven piece.
          ctx.fillStyle = fill;
          for (let j = 0; j < cg; j++) {
            ctx.fillRect(px + j * s, py + j * s, s, s);
            ctx.fillRect(px + (cg - 1 - j) * s, py + j * s, s, s);
          }
        }
      }
    }
  }
}

/**
 * The top or bottom bar, between the two rails. `breakHalf` opens the top
 * rules around the numeral (device px from the centre to each cut), closed
 * with a short hairline tick on each side so the gap reads as a cartouche
 * and not as a missing piece.
 */
export function drawBar(canvas: HTMLCanvasElement, edge: 'top' | 'bottom', g: FrameGeom, w: number, ink: FrameInk, breakHalf = 0) {
  const H = g.bar;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const t = tones(ink);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, H);
  if (edge === 'bottom') ctx.setTransform(1, 0, 0, -1, 0, H);

  const spans: [number, number][] = breakHalf > 0
    ? [[0, Math.round(w / 2 - breakHalf)], [Math.round(w / 2 + breakHalf), w]]
    : [[0, w]];
  for (const [a, b] of spans) {
    if (b <= a) continue;
    ctx.fillStyle = mix(ink, t.thick);
    ctx.fillRect(a, g.margin, b - a, g.thick);
    ctx.fillStyle = mix(ink, t.hair);
    ctx.fillRect(a, H - g.hair, b - a, g.hair);
  }
  if (breakHalf > 0) {
    ctx.fillStyle = mix(ink, t.hair);
    for (const x of [Math.round(w / 2 - breakHalf), Math.round(w / 2 + breakHalf) - g.hair]) {
      ctx.fillRect(x, g.margin, g.hair, H - g.margin);
    }
  }
}

/** --fg / --bg as numbers. Both are hex in global.css. */
export function readInk(): FrameInk {
  const cs = getComputedStyle(document.documentElement);
  const hex = (v: string): Rgb => {
    const h = v.trim().replace('#', '');
    const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  };
  return {
    bg: hex(cs.getPropertyValue('--bg')),
    fg: hex(cs.getPropertyValue('--fg')),
    light: document.documentElement.getAttribute('data-theme') === 'light',
  };
}
