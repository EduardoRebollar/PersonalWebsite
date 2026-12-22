/* =============================================================================
   Pure geometry for the sewn page: thread paths and two-ply yarn. No DOM, no
   React. Ported from LoopSewn.dc.html (`line()`, `spot()`, `yarn()`,
   `blend()`, `passes()`); the numbers are the design's, unchanged.
   ========================================================================== */

/** A point on a thread: x, y, and the distance travelled along it so far. */
export type Pt = readonly [x: number, y: number, along: number];

/** Which model a thread belongs to: FFNN on the left, BiLSTM on the right. */
export type Side = 'l' | 'r';

/** Measured stage, in px. */
export type StageBox = {
  /** Stage width (window width minus the two `--e` margins). */
  w: number;
  /** Stage height. */
  h: number;
  /** Half the word column's width. */
  c: number;
  /** Spool scale: how much of the `--e` margin a spool may fill (≤ 1). */
  s: number;
  /** Thread-weight scale: stage height / 640, kept between 0.62 and 1. */
  k: number;
};

/** Below this width (px) yarn is drawn as a dashed line instead of real plies. */
export const THIN_YARN = 7.4;

/**
 * A word's thread to one spool. It runs level from the word's edge to the
 * edge of the column, then curves onto the spool. `slot` is the word's
 * (possibly fractional) row, `dx` its sideways offset while it moves, and
 * `half` half the word's width, so the thread stops at its edge.
 */
export function threadPoints(box: StageBox, half: number, slot: number, dx: number, side: Side): Pt[] {
  const { w, h, c, s } = box;
  const y = ((slot + 0.5) * h) / 7;
  const m = w / 2 + dx;
  const tx = 24 * s;
  const ty = h / 2 + (slot - 3) * 8.6 * s;
  // Work in "distance from this thread's own edge", then mirror for the right.
  const f = side === 'l' ? (x: number) => x : (x: number) => w - x;
  const m2 = (side === 'l' ? m : w - m) - half;
  const x1 = Math.min(w / 2 - c, m2 - 8);
  const g = x1 - tx;

  const pts: [number, number, number][] = [[f(m2), y, 0]];
  let far = 0;
  const add = (x: number, v: number) => {
    const p = pts[pts.length - 1]!;
    far += Math.hypot(x - p[0], v - p[1]);
    pts.push([x, v, far]);
  };
  add(f(x1), y);
  for (let i = 1; i <= 26; i++) {
    const t = i / 26;
    const u = 1 - t;
    add(
      f(u * u * u * x1 + 3 * u * u * t * (x1 - g * 0.52) + 3 * u * t * t * (tx + g * 0.5) + t * t * t * tx),
      (u * u * u + 3 * u * u * t) * y + (3 * u * t * t + t * t * t) * ty,
    );
  }
  return pts;
}

/** The point `along` px down a thread. */
export function spot(pts: readonly Pt[], along: number): [number, number] {
  let j = 1;
  while (j < pts.length - 1 && pts[j]![2] < along) j++;
  const p = pts[j - 1]!;
  const r = pts[j]!;
  const u = Math.min(1, Math.max(0, (along - p[2]) / (r[2] - p[2] || 1)));
  return [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u];
}

export type Yarn = {
  /** The round base strand. */
  base: string;
  /** Slanted plies laid across it, or the same line again for thin yarn (drawn dashed). */
  plies: string;
  /** Stroke width for the plies. */
  ply: number;
  /** Thin yarn: draw the plies as a dashed line. */
  thin: boolean;
};

const n1 = (v: number) => v.toFixed(1);

/**
 * Two-ply yarn along `pts`, drawn up to fraction `q` of its length at width
 * `w`. Thin yarn (under 7.4 px) reuses the base line as dashes, which looks
 * the same at that size and costs almost nothing.
 */
export function yarn(pts: readonly Pt[], q: number, w: number): Yarn {
  const end = pts[pts.length - 1]![2] * q;
  const first = pts[0]!;
  let d = `M${n1(first[0])} ${n1(first[1])}`;
  let i = 1;
  for (; i < pts.length && pts[i]![2] <= end; i++) d += `L${n1(pts[i]![0])} ${n1(pts[i]![1])}`;
  if (i < pts.length) {
    const p = spot(pts, end);
    d += `L${n1(p[0])} ${n1(p[1])}`;
  }
  if (w < THIN_YARN) return { base: d, plies: d, ply: w, thin: true };

  const gap = Math.max(5.6, w * 0.6);
  const a = w * 0.33;
  const c = w * 0.3;
  let t = '';
  let j = 1;
  for (let s = gap * 0.7; s < end - gap * 0.3; s += gap) {
    while (j < pts.length - 1 && pts[j]![2] < s) j++;
    const p = pts[j - 1]!;
    const r = pts[j]!;
    const l = r[2] - p[2] || 1;
    const u = (s - p[2]) / l;
    const x = (r[0] - p[0]) / l;
    const y = (r[1] - p[1]) / l;
    const X = p[0] + (r[0] - p[0]) * u;
    const Y = p[1] + (r[1] - p[1]) * u;
    t += `M${n1(X + y * a - x * c)} ${n1(Y - x * a - y * c)}L${n1(X - y * a + x * c)} ${n1(Y + x * a + y * c)}`;
  }
  return { base: d, plies: t || 'M0 0', ply: gap * 0.62, thin: false };
}

export type Rgb = readonly [number, number, number];

/** Mix two colors; `t` = 0 gives `a`, 1 gives `b`. */
export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** CSS color for a mix of two colors. */
export function blend(a: Rgb, b: Rgb, t: number): string {
  const m = mixRgb(a, b, t);
  return `rgb(${Math.round(m[0])},${Math.round(m[1])},${Math.round(m[2])})`;
}

/**
 * How many of the BiLSTM's two reading passes have gone over the word in
 * `slot`, each 0 to 1 and eased as the needle crosses it. `pos` runs 0 to 7:
 * one needle reads down from the top, the other up from the bottom.
 */
export function passes(pos: number, slot: number): [number, number] {
  const r = (v: number) => {
    const k = Math.min(1, Math.max(0, v));
    return k * k * (3 - 2 * k);
  };
  return [r(pos - slot), r(pos - (6 - slot))];
}
