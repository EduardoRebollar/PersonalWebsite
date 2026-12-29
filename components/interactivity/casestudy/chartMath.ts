/** Geometry for the page's own SVG charts. */

import { FIRST_YEAR, LAST_YEAR, dtp3Coverage } from '@/content/data/interactivity/dtp3Coverage';

/** A line through one value per step, as an SVG path. `x` takes the value's index. */
export const seriesPath = (
  values: readonly number[],
  x: (index: number) => number,
  y: (value: number) => number,
): string => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');

/**
 * Pushes labels apart until they're `gap` from each other and inside `lo` to
 * `hi`, without changing their order. Each comes back with its `labelY`.
 */
export function spread<T extends { y: number }>(
  items: readonly T[],
  gap: number,
  lo: number,
  hi: number,
): (T & { labelY: number })[] {
  const labels = items.map((item) => ({ ...item, labelY: item.y })).sort((a, b) => a.y - b.y);
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    labels.forEach((label, i) => {
      const above = labels[i - 1];
      if (!above) return;
      const short = gap - (label.labelY - above.labelY);
      if (short <= 0.05) return;
      label.labelY += short / 2;
      above.labelY -= short / 2;
      moved = true;
    });
    const top = labels[0];
    const bottom = labels.at(-1);
    if (top) top.labelY = Math.max(top.labelY, lo);
    if (bottom) bottom.labelY = Math.min(bottom.labelY, hi);
    if (!moved) break;
  }
  return labels;
}

/* ---- The line chart ------------------------------------------------------------- */

/** The drawing's size, and the lines the plot sits between. It fills the room from wall to wall. */
export const PLOT = { width: 1280, height: 610, left: 214, right: 1066, top: 62, bottom: 556 } as const;

/** A country keeps its color whatever else is showing. */
const COLORS: Readonly<Record<string, string>> = {
  Afghanistan: '#6db1ff',
  'Central African Rep.': '#ff8f55',
  Chad: '#2fdcb4',
  "Côte d'Ivoire": '#e9eefb',
  'DR Congo': '#ff9cc4',
  Ethiopia: '#57cf66',
  Nigeria: '#b7a2ff',
  Somalia: '#ff7476',
};

export type CountryLine = {
  country: string;
  /** Percent covered, one value per year from FIRST_YEAR. */
  values: readonly number[];
  color: string;
};

export const countryLines: readonly CountryLine[] = dtp3Coverage.map(({ country, values }) => {
  const color = COLORS[country];
  if (!color) throw new Error(`No line color for ${country}`);
  return { country, values, color };
});

export const yOf = (percent: number): number => PLOT.top + (1 - percent / 100) * (PLOT.bottom - PLOT.top);

/** Where a year stands when the plot starts at `from`. */
export const xOf = (year: number, from: number): number =>
  PLOT.left + ((year - from) / (LAST_YEAR - from)) * (PLOT.right - PLOT.left);

/** The other way round: the year at `x`, between whole years too. */
export const yearAt = (x: number, from: number): number =>
  from + ((x - PLOT.left) / (PLOT.right - PLOT.left)) * (LAST_YEAR - from);

/** A country's line. Years before `from` run off to the left, where the plot is clipped. */
export const linePath = ({ values }: CountryLine, from: number): string =>
  seriesPath(values, (i) => xOf(FIRST_YEAR + i, from), yOf);

/** A country's percent in a year. */
export const valueIn = ({ values }: CountryLine, year: number): number => values[year - FIRST_YEAR] ?? 0;

/** The years under the plot: every fifth, or every third once fewer than 20 years are showing. */
export function tickYears(from: number): number[] {
  const step = LAST_YEAR - from < 20 ? 3 : 5;
  const first = Math.ceil(from / step) * step;
  return Array.from({ length: Math.floor((LAST_YEAR - first) / step) + 1 }, (_, i) => first + i * step);
}
