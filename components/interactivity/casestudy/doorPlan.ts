import type { Point } from './stride';

/* =============================================================================
   A hypothesis test as a door in plan. Shut is no difference. Swung to the
   right, interactive scored higher; to the left, static did. Pure functions:
   the server draws the door at rest with these, and doorEngine.ts swings it
   with the same numbers. Coordinates are rounded, so the server and every
   browser write the same path.
   ========================================================================== */

export const PLAN = { width: 366, height: 250 } as const;
export const HINGE = { x: PLAN.width / 2, y: 30 } as const;
/** Length of the door leaf, and so the radius of its swing. */
export const LEAF = 178;
/** Degrees from shut to a test's limit, the largest difference its door can show. */
const WIDEST = 74;

/** The pointer has to stay this far below the hinge, or the leaf would whip round as it passes. */
const BELOW_HINGE = 6;

const RADIANS = Math.PI / 180;

const tipAt = (value: number, limit: number): Point => {
  const angle = (value / limit) * WIDEST * RADIANS;
  return [HINGE.x + LEAF * Math.sin(angle), HINGE.y + LEAF * Math.cos(angle)];
};
const write = ([x, y]: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** The curve the tip of the leaf follows from one value to another. */
export const swingPath = (from: number, to: number, limit: number): string =>
  `M${write(tipAt(from, limit))}A${LEAF} ${LEAF} 0 0 0 ${write(tipAt(to, limit))}`;

/** Everything the leaf passes over between two values, from the hinge to that curve. */
export const sectorPath = (from: number, to: number, limit: number): string =>
  `${swingPath(from, to, limit)}L${HINGE.x} ${HINGE.y}Z`;

/** Turns the leaf, which is drawn shut, to a value. */
export const leafTransform = (value: number, limit: number): string =>
  `rotate(${((-value / limit) * WIDEST).toFixed(2)} ${HINGE.x} ${HINGE.y})`;

/** The value a leaf pointing at a place in the plan would show, which can be past the limit. */
export const valueTowards = ([x, y]: Point, limit: number): number =>
  (Math.atan2(x - HINGE.x, Math.max(BELOW_HINGE, y - HINGE.y)) / RADIANS / WIDEST) * limit;

/** To the two decimals the paper reports, so a reading and its place in the interval can't disagree. */
export const toReading = (value: number): number => Math.round(value * 100) / 100;

/** A reading the way the paper prints its estimates: +0.33, −0.63. */
export const signed = (reading: number): string =>
  `${reading < 0 ? '−' : reading > 0 ? '+' : ''}${Math.abs(reading).toFixed(2)}`;
