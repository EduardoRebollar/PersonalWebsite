import { bandOf, scatterPlot } from '@/content/data/interactivity/studyCharts';
import type { Point } from './stride';

/* =============================================================================
   The study's scatter plot: where its dots go, and where the names of the
   highlighted ones fit. Pure functions, in the drawing's own units.
   ========================================================================== */

export const PLOT = { width: 419, height: 316, left: 54, right: 406, top: 10, bottom: 256 } as const;
export const DOT = 7;

export const xOf = (percent: number): number => PLOT.left + (percent / 100) * (PLOT.right - PLOT.left);
export const yOf = (percent: number): number => PLOT.top + (1 - percent / 100) * (PLOT.bottom - PLOT.top);

export type Dot = { country: string; x: number; y: number; band: number };

/** One dot per country: coverage in 2000 across, in 2024 up. Its color is the band of 2024. */
export const dots: readonly Dot[] = scatterPlot.map(({ country, in2000, in2024 }) => ({
  country,
  x: xOf(in2000),
  y: yOf(in2024),
  band: bandOf(in2024),
}));

/* ---- Names ------------------------------------------------------------------------ */

type Box = { left: number; top: number; right: number; bottom: number };
type Anchor = 'start' | 'middle' | 'end';
type Line = readonly [from: Point, to: Point];

export type DotName = {
  country: string;
  /** The middle of the line of text, at the end `anchor` says. */
  at: Point;
  anchor: Anchor;
  /** A line from its dot, for a name that had to go further out. */
  lead: Line | null;
  box: Box;
};

/** How the names fit a window: how far right one can end, and how large they are beside the drawing. */
export type Fit = {
  reach: number;
  /** 1 while the drawing has its full size. Where it's smaller, the names stay 14.5px, so they take more of it. */
  scale: number;
};
/** With room beside the plot, and the plot at its full size. */
export const ROOMY: Fit = { reach: 500, scale: 1 };
/** How wide each name is drawn, measured in the page's font at 14.5px. */
const WIDTHS: Readonly<Record<string, number>> = {
  Algeria: 47,
  Benin: 38,
  'Burkina Faso': 85,
  Cameroon: 70,
  'Central African Rep.': 132,
  Chad: 36,
  Egypt: 40,
  Eritrea: 45,
  Ethiopia: 55,
  Guinea: 48,
  Kenya: 41,
  Libya: 36,
  Madagascar: 81,
  Mali: 28,
  Mozambique: 86,
  Namibia: 55,
  Niger: 37,
  Nigeria: 48,
  'South Africa': 83,
  Sudan: 43,
  Tanzania: 58,
};
/** Half a line's height, and the space a name keeps from the ends of others. */
const HALF_LINE = 8;
const APART = 4;
/** Names stay right of the axis labels, and above the axis. */
const LEFTMOST = 58;
const LOWEST = 254;

type Places = { distances: readonly number[]; directions: readonly number[]; highest: number };
/** Places to try, nearest first, and how high a name can go. Past NEAR, a name gets a line back to its dot. */
const PLACES: Places = {
  distances: [12, 20, 30, 42, 56, 72, 90, 110],
  directions: [0, 180, -90, 90, -30, 30, -60, 60, -150, 150, -120, 120],
  highest: -8,
};
/** On a smaller plot the names take more of it, so some have to look further. */
const MORE_PLACES: Places = {
  distances: [...PLACES.distances, 130, 150, 175, 200],
  directions: [...PLACES.directions, -15, 15, -45, 45, -75, 75, 165, -165, 135, -135, 105, -105],
  highest: -22,
};
const NEAR = 20;
/** What a line through a name costs: more than any place does otherwise. */
const CROSSED = 200;
/** From each side of the plot. */
const OTHER_ORDERS: readonly ((a: Dot, b: Dot) => number)[] = [
  (a, b) => b.x - a.x,
  (a, b) => a.x - b.x,
  (a, b) => a.y - b.y,
  (a, b) => b.y - a.y,
];

const overlap = (a: Box, b: Box, margin = 0): boolean =>
  a.left < b.right + margin && a.right > b.left - margin && a.top < b.bottom + margin && a.bottom > b.top - margin;

const around = ({ x, y }: Dot, r: number): Box => ({ left: x - r, top: y - r, right: x + r, bottom: y + r });

const distanceTo = (box: Box, { x, y }: Dot): number =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));

/** Whether a line from a dot to `to` runs over another dot. */
function runsOver(from: Dot, [x, y]: Point, other: Dot): boolean {
  const [dx, dy] = [x - from.x, y - from.y];
  const along = ((other.x - from.x) * dx + (other.y - from.y) * dy) / (dx * dx + dy * dy);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(from.x + t * dx - other.x, from.y + t * dy - other.y) < DOT + 2;
}

/** Whether a line runs through a box: what's left of it after cutting it at the four sides. */
function runsThrough([[x1, y1], [x2, y2]]: Line, { left, top, right, bottom }: Box, apart = APART): boolean {
  let [enters, leaves] = [0, 1];
  for (const [start, step, low, high] of [
    [x1, x2 - x1, left - apart, right + apart],
    [y1, y2 - y1, top, bottom],
  ] as const) {
    if (step === 0) {
      if (start <= low || start >= high) return false;
      continue;
    }
    const [a, b] = [(low - start) / step, (high - start) / step];
    enters = Math.max(enters, Math.min(a, b));
    leaves = Math.min(leaves, Math.max(a, b));
  }
  return enters < leaves;
}

/** One place to put a dot's name: `r` away, in a direction. Up and down go a little further, to clear the dot. */
function placeFor(dot: Dot, r: number, degrees: number, scale: number): Pick<DotName, 'at' | 'anchor' | 'box'> {
  const angle = (degrees * Math.PI) / 180;
  const steep = Math.abs(degrees);
  const x = dot.x + r * Math.cos(angle);
  const y = dot.y + r * Math.sin(angle) * (steep === 90 ? 1.25 : 1);
  const anchor = steep < 70 ? 'start' : steep > 110 ? 'end' : 'middle';
  const width = (WIDTHS[dot.country] ?? 0) * scale;
  const half = HALF_LINE * scale;
  const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
  return { at: [x, y], anchor, box: { left, top: y - half, right: left + width, bottom: y + half } };
}

const leadTo = (dot: Dot, [x, y]: Point, anchor: Anchor, scale: number): Line => {
  // Up or down, the line stops at the edge of the text and not in its middle.
  const end = anchor === 'middle' ? y - Math.sign(y - dot.y) * (HALF_LINE * scale + 1) : y;
  return [
    [dot.x, dot.y],
    [x, end],
  ];
};

/**
 * The nearest free place for one dot's name: never on another name or a
 * highlighted dot, never past `reach`, and off the faded dots where it can. It
 * also avoids sitting closer to another highlighted dot than to its own. A line
 * back to its dot never crosses another highlighted dot, and crosses a name only
 * when there's no other place.
 */
function nameFor(dot: Dot, lit: readonly Dot[], others: readonly DotName[], { reach, scale }: Fit): DotName | null {
  const { distances, directions, highest } = scale > 1 ? MORE_PLACES : PLACES;
  let best: DotName | null = null;
  let least = Infinity;
  for (const r of distances) {
    const isFar = r > NEAR;
    for (const [i, degrees] of directions.entries()) {
      const { at, anchor, box } = placeFor(dot, r, degrees, scale);
      const isOff = box.left < LEFTMOST || box.right > reach || box.top < highest || box.bottom > LOWEST;
      if (isOff || others.some((name) => overlap(box, name.box, 1))) continue;
      if (lit.some((o) => overlap(box, around(o, DOT + 1)) || (isFar && o !== dot && runsOver(dot, at, o)))) continue;
      const covered = dots.filter((o) => overlap(box, around(o, DOT))).length;
      const nearerOthers = lit.filter((o) => o !== dot && distanceTo(box, o) < distanceTo(box, dot) + 2).length;
      const lead = isFar ? leadTo(dot, at, anchor, scale) : null;
      const crossed = others.filter(
        (name) => (lead && runsThrough(lead, name.box)) || (name.lead && runsThrough(name.lead, box)),
      ).length;
      const cost = r + i * 0.6 + covered * 14 + (isFar ? 0 : nearerOthers * 16) + crossed * CROSSED;
      if (cost >= least) continue;
      least = cost;
      best = { country: dot.country, at, anchor, box, lead };
    }
  }
  return best;
}

/** Names dots one after another, so whoever comes first gets the nearest place. */
function nameInOrder(inOrder: readonly Dot[], fit: Fit): DotName[] {
  const names = new Map<Dot, DotName>();
  // The second time round, a name moves only if a line that came later crosses it.
  for (const dot of [...inOrder, ...inOrder]) {
    const others = inOrder.flatMap((o) => (o === dot ? [] : (names.get(o) ?? [])));
    const name = nameFor(dot, inOrder, others, fit);
    if (name) names.set(dot, name);
  }
  return [...names.values()];
}

/** How many names have another's line through their letters, and not just past the edge of their box. */
const countCrossed = (names: readonly DotName[]): number =>
  names.filter((name) => {
    const { left, top, right, bottom } = name.box;
    const letters = { left: left + 2, top: top + 2, right: right - 2, bottom: bottom - 2 };
    return names.some((other) => other !== name && other.lead && runsThrough(other.lead, letters, 0));
  }).length;

/**
 * Names for the dots in the picked bands, the most crowded dots first. In a
 * small window that can leave a line through a name. Then other orders get a
 * try, and the one that names the most dots with the fewest lines through names
 * stays.
 */
export function nameDots(picked: readonly number[], fit = ROOMY): DotName[] {
  const lit = dots.filter(({ band }) => picked.includes(band));
  const neighbors = (dot: Dot) => lit.filter((o) => Math.hypot(o.x - dot.x, o.y - dot.y) < 60).length;
  let best = nameInOrder([...lit].sort((a, b) => neighbors(b) - neighbors(a) || b.x - a.x), fit);
  let crossed = countCrossed(best);
  for (const order of OTHER_ORDERS) {
    if (!crossed) break;
    const names = nameInOrder([...lit].sort(order), fit);
    const count = countCrossed(names);
    if (names.length < best.length || (names.length === best.length && count >= crossed)) continue;
    best = names;
    crossed = count;
  }
  return best;
}
