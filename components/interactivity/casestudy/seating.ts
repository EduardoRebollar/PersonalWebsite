import { startedWith } from '@/content/data/interactivity/measures';
import type { Point } from './stride';

/* =============================================================================
   Where everyone sits in the study design plan, and how they get from one
   version to the other. Pure functions: the server draws people in their seats
   with these, and swapEngine.ts walks them with the same numbers.
   ========================================================================== */

export type Version = 'static' | 'interactive';
/** The session's two halves. Everyone swaps versions in between. */
export type Half = 1 | 2;
export type Seat = { version: Version; desk: number; at: Point };

/** The plan: two rooms with an opening in the wall between them. */
export const PLAN = { width: 1184, height: 440 } as const;
export const OPENING = { from: 140, to: 286 } as const;
const MIDDLE = PLAN.width / 2;

export const DESKS = 12;
const PER_ROW = 4;
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.94;

const rowOf = (desk: number): number => Math.floor(desk / PER_ROW);
const placeInRow = (desk: number): number => desk % PER_ROW;
const other = (version: Version): Version => (version === 'static' ? 'interactive' : 'static');

export const seatAt = (version: Version, desk: number): Point => [
  (version === 'static' ? 0 : MIDDLE) + 82 + placeInRow(desk) * 143,
  126 + rowOf(desk) * 141,
];

/**
 * Desks fill up in the order people are listed, and everyone keeps their desk
 * number on the other side. So nobody ever changes rows, and one order, back
 * row first, draws the people in front in front throughout.
 */
const sitters = startedWith
  .map((version, person) => ({
    person,
    version,
    desk: startedWith.slice(0, person).filter((v) => v === version).length,
  }))
  .sort((a, b) => rowOf(a.desk) - rowOf(b.desk));

/** Who is who, in drawing order. `person` picks the look. */
export const people: readonly number[] = sitters.map(({ person }) => person);

/** Everyone's seat in one half of the session, in drawing order. */
export const seatsIn = (half: Half): readonly Seat[] =>
  sitters.map(({ version: first, desk }) => {
    const version = half === 1 ? first : other(first);
    return { version, desk, at: seatAt(version, desk) };
  });

/* ---- Getting there --------------------------------------------------------------- */

/** People walk along the front of their desks, and up and down beside the middle wall. */
const IN_FRONT = 7;
const BESIDE_WALL = 34;
/** Two lines pass each other in the opening. */
const LANE: Readonly<Record<Version, number>> = { static: 238, interactive: 272 };

export const isInteractive = ([x]: Point): boolean => x > MIDDLE;

/**
 * The corners of the way from `from` to a seat: along the desks, through the
 * opening, and along the desks on the other side. Someone who turns round
 * partway only walks back what they've walked, and nobody goes through a wall.
 */
export function wayTo({ version, at: [seatX, seatY] }: Seat, from: Point): readonly Point[] {
  const across = version === 'interactive' ? 1 : -1;
  const aisle = seatY + IN_FRONT;
  const near = MIDDLE - across * BESIDE_WALL;
  const far = MIDDLE + across * BESIDE_WALL;
  const sitDown: readonly Point[] = [[seatX, aisle], [seatX, seatY]];
  /** How far past the middle wall they are already. */
  const past = (from[0] - MIDDLE) * across;

  if (past > BESIDE_WALL) return [[from[0], aisle], ...sitDown];
  if (past > 0) return [[far, from[1]], [far, aisle], ...sitDown];

  const lane = LANE[version];
  const through: readonly Point[] = [[far, lane], [far, aisle], ...sitDown];
  if (past > -BESIDE_WALL) return through;
  if (past === -BESIDE_WALL) return [[near, lane], ...through];
  return [[from[0], aisle], [near, aisle], [near, lane], ...through];
}

/** Seconds before someone sets off: along each row, then row by row, one side half a beat behind. */
export const waitAt = ({ version, desk }: Seat): number =>
  placeInRow(desk) * 0.21 + rowOf(desk) * 0.33 + (version === 'static' ? 0.09 : 0);
