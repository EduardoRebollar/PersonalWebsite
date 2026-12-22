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

/* ---- Cords between sections ------------------------------------------------- */

/**
 * `in`: the two edge threads leave the edges, meet in the middle and twist
 * into one (the models are treated the same). `out`: from the middle back out
 * to the edges. `join`: from the edges to a button in the middle.
 */
export type CordKind = 'in' | 'out' | 'join';

/** Path data for one cord frame. `o*` is the indigo strand laid back on top
    at every other crossing of the twist. */
export type CordPaths = {
  lb: string;
  lt: string;
  rb: string;
  rt: string;
  ob: string;
  ot: string;
  /** Ply stroke width (the base strand is `thick`). */
  ply: number;
  /** Thin yarn: plies drawn as a dashed line. */
  thin: boolean;
};

/** Cord yarn weight: thinner when the `--e` margin is narrow (phones). */
export const cordThickness = (s: number): number => (s < 0.7 ? 6 : 8.5);

/**
 * One frame of a cord `w` × `h` px, drawn to fraction `q`. Port of the
 * design's `cord()`; x = 0 and x = w are the edge threads' centers.
 */
export function cordPaths(kind: CordKind, w: number, h: number, thick: number, q: number): CordPaths {
  const c = w / 2;
  const amp = thick * 0.62;
  const half = thick * 2.7;
  const meet = kind === 'in' ? h * 0.56 : 0;
  type P = [number, number];
  type Curve = (t: number) => P;

  const make = (fn: Curve, n: number): [number, number, number][] => {
    const pts: [number, number, number][] = [];
    let far = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y] = fn(i / n);
      const p = pts[pts.length - 1];
      if (p) far += Math.hypot(x - p[0], y - p[1]);
      pts.push([x, y, far]);
    }
    return pts;
  };
  const bez =
    (a: P, b: P, d: P, e: P): Curve =>
    (t) => {
      const u = 1 - t;
      const at = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * d[i] + t * t * t * e[i];
      return [at(0), at(1)];
    };

  const strand = (sg: 1 | -1): [number, number, number][] => {
    const f = (x: number) => c + sg * x;
    const x0 = -c;
    const near = -amp;
    if (kind === 'in') {
      const a = bez([x0, 0], [x0, meet * 0.92], [near, meet * 0.12], [near, meet]);
      const twist: Curve = (t) => [near * Math.cos((Math.PI * (h - meet) * t) / half), meet + (h - meet) * t];
      const A = make((t) => {
        const p = a(t);
        return [f(p[0]), p[1]];
      }, 40);
      let prev = A[40]!;
      let run = prev[2];
      make((t) => {
        const p = twist(t);
        return [f(p[0]), p[1]];
      }, 60)
        .slice(1)
        .forEach((p) => {
          run += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
          prev = p;
          A.push([p[0], p[1], run]);
        });
      return A;
    }
    const a =
      kind === 'out'
        ? bez([near, 0], [near, h * 0.86], [x0, h * 0.1], [x0, h])
        : bez([x0, 0], [x0, h * 0.9], [near, h * 0.1], [near, h]);
    return make((t) => {
      const p = a(t);
      return [f(p[0]), p[1]];
    }, 44);
  };

  const L = strand(1);
  const R = strand(-1);
  const l = yarn(L, q, thick);
  const r = yarn(R, q, thick);
  let ob = '';
  let ot = '';
  if (kind === 'in') {
    // Every other crossing, the left thread goes over.
    const end = L[L.length - 1]![2] * q;
    for (let j = 0; meet + half * j < h; j += 2) {
      const part = L.filter((p) => p[1] >= meet + half * j && p[1] <= meet + half * (j + 1) && p[2] <= end);
      if (part.length > 1) {
        const o = part[0]![2];
        const y = yarn(
          part.map((p): Pt => [p[0], p[1], p[2] - o]),
          1,
          thick,
        );
        ob += y.base;
        ot += y.plies;
      }
    }
  }
  const none = 'M0 0';
  return {
    lb: q > 0 ? l.base : none,
    lt: q > 0 ? l.plies : none,
    rb: q > 0 ? r.base : none,
    rt: q > 0 ? r.plies : none,
    ob: ob || none,
    ot: ot || none,
    ply: l.ply,
    thin: l.thin,
  };
}

/* ---- Knitted scarves ------------------------------------------------------------ */

/** Stitches in a scarf: one per test comment. */
export const SCARF_STITCHES = 7979;
/** One stitch is 8 × 6 viewBox units. */
const KNIT_W = 8;
const KNIT_H = 6;

/** Scarf rows: 42 on wide screens, 114 when the page is under 640 px wide. */
export const scarfRows = (width: number): number => (width < 640 ? 114 : 42);

/** The scarf's viewBox for `rows` rows. */
export const scarfViewBox = (rows: number): string =>
  `0 0 ${Math.ceil(SCARF_STITCHES / rows) * KNIT_W} ${rows * KNIT_H}`;

/**
 * Stitches `a` to `b` as one stepped outline, filled column by column, top to
 * bottom, from the model's own side (`mirror` fills from the right). A single
 * path per group, so a frame costs a few numbers, not 7,979 shapes. Port of
 * the design's `block()`; the last column can be part full.
 */
export function scarfBlock(a: number, b: number, mirror: boolean, rows: number): string {
  if (b <= a) return 'M0 0';
  const R = rows;
  const W = Math.ceil(SCARF_STITCHES / R) * KNIT_W;
  const H = R * KNIT_H;
  const x = (v: number) => (mirror ? W - v : v);
  const ca = Math.floor(a / R);
  const ra = (a % R) * KNIT_H;
  const cb = Math.floor(b / R);
  const rb = (b % R) * KNIT_H;
  const x0 = ca * KNIT_W;
  const xb = cb * KNIT_W;
  if (ca === cb) return `M${x(x0)} ${ra}H${x(x0 + KNIT_W)}V${rb}H${x(x0)}Z`;
  return `M${x(x0)} ${ra}H${x(x0 + KNIT_W)}V0${rb ? `H${x(xb + KNIT_W)}V${rb}` : ''}H${x(xb)}V${H}H${x(x0)}Z`;
}
