import { startedWith } from '@/content/data/interactivity/measures';
import type { Layout } from './layout';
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

/** Each version's room. They stand side by side, or on a phone one over the other. */
export const ROOM = { width: 592, height: 440 } as const;

type Plan = {
  width: number;
  height: number;
  /** The top left corner of the interactive room. The static one starts at 0,0. */
  interactiveAt: Point;
  /** The opening in the wall between the rooms. */
  opening: { from: number; to: number };
  /** Where the desks stand in each row, from the room's left wall. */
  columns: readonly number[];
};

export const PLANS: Readonly<Record<Layout, Plan>> = {
  wide: {
    width: ROOM.width * 2,
    height: ROOM.height,
    interactiveAt: [ROOM.width, 0],
    opening: { from: 140, to: 286 },
    columns: [82, 225, 368, 511],
  },
  narrow: {
    width: ROOM.width,
    height: ROOM.height * 2,
    interactiveAt: [0, ROOM.height],
    opening: { from: 223, to: 369 },
    // An aisle down the middle, for the way through.
    columns: [70, 211, 381, 522],
  },
};

export const DESKS = 12;
const PER_ROW = 4;
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.94;

const rowOf = (desk: number): number => Math.floor(desk / PER_ROW);
const placeInRow = (desk: number): number => desk % PER_ROW;
const other = (version: Version): Version => (version === 'static' ? 'interactive' : 'static');

export function seatAt(version: Version, desk: number, layout: Layout): Point {
  const { interactiveAt, columns } = PLANS[layout];
  const [left, top] = version === 'interactive' ? interactiveAt : [0, 0];
  return [left + columns[placeInRow(desk)]!, top + 126 + rowOf(desk) * 141];
}

/**
 * Desks fill up in the order people are listed, and everyone keeps their desk
 * number on the other side. So nobody ever changes rows, and side by side one
 * order, back row first, draws the people in front in front throughout.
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
export const seatsIn = (half: Half, layout: Layout): readonly Seat[] =>
  sitters.map(({ version: first, desk }) => {
    const version = half === 1 ? first : other(first);
    return { version, desk, at: seatAt(version, desk, layout) };
  });

/* ---- Getting there --------------------------------------------------------------- */

export const isInteractive = ([x, y]: Point, layout: Layout): boolean =>
  layout === 'wide' ? x > ROOM.width : y > ROOM.height;

/** People walk along the front of their desks. */
const IN_FRONT = 7;

/** Side by side: up and down beside the middle wall, where two lines pass each other in the opening. */
const BESIDE_WALL = 34;
const LANE_ACROSS: Readonly<Record<Version, number>> = { static: 238, interactive: 272 };

function wayAcross({ version, at: [seatX, seatY] }: Seat, from: Point): readonly Point[] {
  const across = version === 'interactive' ? 1 : -1;
  const aisle = seatY + IN_FRONT;
  const near = ROOM.width - across * BESIDE_WALL;
  const far = ROOM.width + across * BESIDE_WALL;
  const sitDown: readonly Point[] = [[seatX, aisle], [seatX, seatY]];
  /** How far past the middle wall they are already. */
  const past = (from[0] - ROOM.width) * across;

  if (past > BESIDE_WALL) return [[from[0], aisle], ...sitDown];
  if (past > 0) return [[far, from[1]], [far, aisle], ...sitDown];

  const lane = LANE_ACROSS[version];
  const through: readonly Point[] = [[far, lane], [far, aisle], ...sitDown];
  if (past > -BESIDE_WALL) return through;
  if (past === -BESIDE_WALL) return [[near, lane], ...through];
  return [[from[0], aisle], [near, aisle], [near, lane], ...through];
}

/** One over the other: two lines pass each other in the aisle down the middle. */
const LANE_DOWN: Readonly<Record<Version, number>> = { static: 279, interactive: 313 };
const inAisle = (x: number): boolean => x >= LANE_DOWN.static && x <= LANE_DOWN.interactive;

function wayDown({ version, at: [seatX, seatY] }: Seat, from: Point): readonly Point[] {
  const down = version === 'interactive' ? 1 : -1;
  const aisle = seatY + IN_FRONT;
  const lane = LANE_DOWN[version];
  const sitDown: readonly Point[] = [[lane, aisle], [seatX, aisle], [seatX, seatY]];

  if (inAisle(from[0])) return [[lane, from[1]], ...sitDown];
  // Beside the desks of their row, in the room they're going to or the one they're leaving.
  if ((from[1] - ROOM.height) * down > 0) return [[from[0], aisle], [seatX, aisle], [seatX, seatY]];
  const ownAisle = aisle - down * ROOM.height;
  return [[from[0], ownAisle], [lane, ownAisle], ...sitDown];
}

/**
 * The corners of the way from `from` to a seat: along the desks, through the
 * opening, and along the desks on the other side. Someone who turns round
 * partway only walks back what they've walked, and nobody goes through a wall.
 */
export const wayTo = (seat: Seat, from: Point, layout: Layout): readonly Point[] =>
  (layout === 'wide' ? wayAcross : wayDown)(seat, from);

/** Seconds before someone sets off: along each row, then row by row, one side half a beat behind. */
export const waitAt = ({ version, desk }: Seat): number =>
  placeInRow(desk) * 0.21 + rowOf(desk) * 0.33 + (version === 'static' ? 0.09 : 0);
