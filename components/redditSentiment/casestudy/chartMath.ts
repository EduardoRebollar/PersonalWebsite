/* =============================================================================
   Math for the scatter plot in "Turn down the background noise". Pure functions,
   no DOM. One chart unit is one CSS pixel, so dots, line and labels keep their
   size on every screen.
   ========================================================================== */

import type { Mix, View } from '@/content/data/redditSentiment/caseStudy';

export type Point = readonly [mood: number, value: number];

/* ---- Line of best fit and its band ---------------------------------------- */

export type Fit = {
  /** The line's height at a mood. */
  at: (mood: number) => number;
  /** Half the height of the 95% confidence band at a mood. */
  half: (mood: number) => number;
  /** Average of all values: where a flat line would sit. */
  mean: number;
};

/** Two-sided 95% t values: 56 degrees of freedom for singles, 21 for LPs. */
export const T_95: Record<View, number> = { week: 2.003, quarter: 2.08 };

export function bestFit(points: readonly Point[], t95: number): Fit {
  const n = points.length;
  const mx = points.reduce((s, [x]) => s + x, 0) / n;
  const my = points.reduce((s, [, y]) => s + y, 0) / n;
  const sxx = points.reduce((s, [x]) => s + (x - mx) ** 2, 0);
  const slope = points.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / sxx;
  const spread = Math.sqrt(
    points.reduce((s, [x, y]) => s + (y - my - slope * (x - mx)) ** 2, 0) / (n - 2),
  );
  return {
    at: (x) => my + slope * (x - mx),
    half: (x) => t95 * spread * Math.sqrt(1 / n + (x - mx) ** 2 / sxx),
    mean: my,
  };
}

/** 25 even moods from the gloomiest record to the happiest. The line stops where the data does. */
export function moodSteps(points: readonly Point[]): number[] {
  const moods = points.map(([x]) => x);
  const from = Math.min(...moods);
  const to = Math.max(...moods);
  return Array.from({ length: 25 }, (_, i) => from + ((to - from) * i) / 24);
}

/** True when a flat line stays inside the band all the way across. Picks the sentence above the chart. */
export const flatLineFits = (fit: Fit, moods: readonly number[]): boolean =>
  moods.every((x) => Math.abs(fit.at(x) - fit.mean) <= fit.half(x));

/* ---- Layout ----------------------------------------------------------------- */

export type Box = {
  width: number;
  small: boolean;
  /** Left edge of the screen. The axis words sit in this gutter. */
  left: number;
  /** Height of the screen. The whole SVG is 88 px taller, for the tuner. */
  height: number;
  pad: number;
  radius: number;
};

/**
 * Small layout under 520 px of chart width (not window width). `short` is a
 * phone on its side: low enough to see the records and the tuner together.
 */
export function chartBox(width: number, view: View, short = false): Box {
  const small = width < 520;
  const lp = view === 'quarter';
  return {
    width,
    small,
    left: small ? 46 : 92,
    height: small ? 300 : short ? 226 : 386,
    pad: small ? 15 : 30,
    radius: lp ? (small ? 5 : 6.5) : small ? 4.2 : 5.5,
  };
}

/** Mood from left to right, then value from top to bottom. */
const EDGES: Record<View, readonly [number, number, number, number]> = {
  week: [-0.2, 0.92, 16.8, -15.2],
  quarter: [0.12, 0.88, 21.5, -17.5],
};

export const gridValues: Record<View, readonly number[]> = {
  week: [15, 10, 5, 0, -5, -10],
  quarter: [20, 10, 0, -10],
};
export const moodTicks: Record<View, readonly number[]> = {
  week: [0, 0.2, 0.4, 0.6, 0.8],
  quarter: [0.2, 0.4, 0.6, 0.8],
};

export function scales(box: Box, view: View) {
  const [from, to, top, bottom] = EDGES[view];
  return {
    x: (mood: number) =>
      box.left + box.pad + ((mood - from) / (to - from)) * (box.width - box.left - 2 * box.pad),
    y: (value: number) => 3 + ((top - value) / (top - bottom)) * (box.height - 6),
  };
}

/** Two slivers of light across a small record, like the ones on the turntable. */
export function shinePath(r: number): string {
  const at = (deg: number) =>
    `${(r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(-r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
  const sliver = (a: number, b: number) => `M0 0L${at(a)}A${r} ${r} 0 0 1 ${at(b)}Z`;
  return sliver(-26, 14) + sliver(170, 190);
}

/* ---- Labels ------------------------------------------------------------------- */

type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
type Spot = readonly [x: number, y: number];

const overlap = (a: Rect, b: Rect): number =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/**
 * How far above (−) or below (+) the picked dot its name tag sits. The tag
 * slides along a pole until it covers as few other records as it can.
 */
export function placeTag(
  dots: readonly Spot[],
  picked: number,
  tagWidth: number,
  box: Box,
): number {
  const me = dots[picked];
  if (!me) return 0;
  const half = tagWidth / 2;
  const tx = Math.max(box.left + half + 10, Math.min(box.width - half - 10, me[0]));
  let best = 0;
  let least = Infinity;
  for (let ty = 20; ty <= box.height - 20; ty += 4) {
    const offset = ty - me[1];
    if (Math.abs(offset) < box.radius + 28) continue;
    let cost = Math.abs(offset) * 0.22 + (offset > 0 ? 4 : 0);
    dots.forEach(([x, y], i) => {
      if (
        i !== picked &&
        Math.abs(x - tx) < half + box.radius + 2 &&
        Math.abs(y - ty) < 16 + box.radius
      ) {
        cost += 30;
      }
    });
    if (cost < least) {
      least = cost;
      best = offset;
    }
  }
  return best;
}

export type PlacedName = {
  /** Offset from the dot's center. */
  dx: number;
  dy: number;
  anchor: 'start' | 'middle' | 'end';
  rect: Rect;
  /** False when nothing around the dot is clear enough. It shows once the dot is picked. */
  fits: boolean;
};

/**
 * Puts each ticker in the clearest of eight spots around its dot. `widths` are
 * the measured text widths, `line` runs from [x0, y0] to [x1, y1], and `zeroY`
 * is the "No change" line. Only the three-month view shows tickers.
 */
export function placeNames(
  dots: readonly Spot[],
  widths: readonly number[],
  line: Rect,
  zeroY: number,
  box: Box,
): PlacedName[] {
  const r = box.radius;
  const o = r * 0.72;
  type Option = readonly [dx: number, dy: number, align: 0 | 0.5 | 1, cost: number];
  const below: Option = [0, r + 14, 0.5, 0];
  const options: readonly Option[] = [
    below,
    [0, -r - 5, 0.5, 1],
    [r + 5, 4.5, 0, 2],
    [-r - 5, 4.5, 1, 2],
    [o + 3, r + 9, 0, 4],
    [-o - 3, r + 9, 1, 4],
    [o + 3, -r - 1, 0, 4],
    [-o - 3, -r - 1, 1, 4],
  ];
  const [ax, ay, zx, zy] = line;
  const lineY = (x: number) => ay + ((zy - ay) * (x - ax)) / (zx - ax);
  const rectOf = (i: number, [dx, dy, align]: Option): Rect => {
    const [cx, cy] = dots[i] ?? [0, 0];
    const w = widths[i] ?? 0;
    const x = cx + dx - w * align;
    return [x - 1, cy + dy - 11, x + w + 1, cy + dy + 2];
  };
  const chosen: Option[] = dots.map(() => below);

  const costOf = (i: number, option: Option): number => {
    const q = rectOf(i, option);
    if (q[0] < box.left + 5 || q[2] > box.width - 5 || q[1] < 5 || q[3] > box.height - 5) return 999;
    let cost: number = option[3];
    dots.forEach(([x, y], k) => {
      if (k === i) return;
      cost += overlap(q, [x - r - 1, y - r - 1, x + r + 1, y + r + 1]) * 0.6;
      cost += overlap(q, rectOf(k, chosen[k] ?? below)) * 0.5;
    });
    for (let x = q[0]; x <= q[2]; x += 4) {
      if (x > ax && x < zx) {
        const y = lineY(x);
        if (y > q[1] - 3 && y < q[3] + 3) cost += 3;
      }
    }
    if (zeroY > q[1] && zeroY < q[3]) cost += 6;
    return cost;
  };

  for (let pass = 0; pass < 8; pass += 1) {
    dots.forEach((_, i) => {
      chosen[i] = options.reduce(
        (best, option) => (costOf(i, option) < costOf(i, best) ? option : best),
        chosen[i] ?? below,
      );
    });
  }
  return dots.map((_, i) => {
    const option = chosen[i] ?? below;
    return {
      dx: option[0],
      dy: option[1],
      anchor: option[2] === 0 ? 'start' : option[2] === 1 ? 'end' : 'middle',
      rect: rectOf(i, option),
      fits: costOf(i, option) < 40,
    };
  });
}

/** Hides a ticker while the name tag or the picked record sits on top of it. */
export const isCovered = (name: PlacedName, tag: Rect, picked: Spot, r: number): boolean =>
  overlap(name.rect, tag) > 0 ||
  overlap(name.rect, [picked[0] - r - 7, picked[1] - r - 7, picked[0] + r + 7, picked[1] + r + 7]) > 0;

/** Which readings the chance gauge can show: 0 to 20% across ±56 degrees. */
export const chanceAngle = (percent: number): number => -56 + (Math.min(20, percent) / 20) * 112;
/** The mood gauge: −1 to +1 across ±56 degrees. */
export const moodAngle = (mood: number): number => mood * 56;
/** The knob: three stops, 60 degrees apart. */
export const knobAngle = (mix: Mix): number => -60 + mix * 60;
