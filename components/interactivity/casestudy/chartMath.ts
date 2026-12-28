/** Geometry for the page's own SVG charts. */

/** A line through one value per step, as an SVG path. `x` takes the value's index. */
export const seriesPath = (
  values: readonly number[],
  x: (index: number) => number,
  y: (value: number) => number,
): string => values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
