import {
  PARTICIPANTS,
  measuredAccuracy,
  perceivedAccuracy,
  saidItHelped,
  verdicts,
  type Verdict,
} from '@/content/data/interactivity/measures';
import { SHAPES as FLOOR_SHAPES, placeAlong } from './floorPlan';
import type { Layout } from './layout';
import type { Point } from './stride';

/* =============================================================================
   Where everyone stands in the Conclusions plan: sorted by what they said about
   their accuracy, then by what they scored as well. Pure functions: the server
   draws the first sorting with these, and verdictEngine.ts walks people to the
   second with the same numbers.
   ========================================================================== */

export type Sorting = 'said' | 'scored';

type Shape = {
  width: number;
  height: number;
  /** People stand in rows, and take them in this order, so nobody hides a neighbor. */
  rows: readonly number[];
  /** People keep this far from the walls of their room. */
  inset: number;
};

/** The plan, and the one for a narrow room, which is the same as in Measures. */
export const SHAPES: Readonly<Record<Layout, Shape>> = {
  wide: { width: 1184, height: 306, rows: [178, 294, 236], inset: 0 },
  narrow: { ...FLOOR_SHAPES.narrow, inset: 15 },
};
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.76;

/** Everyone gets the same width of floor, so each room is as wide as its share of the people. */
const eachIn = (layout: Layout): number => SHAPES[layout].width / PARTICIPANTS;

/** The wall beside the people who didn't say it helped, and the one that comes in between the two kinds who did. */
const wallsIn = (layout: Layout) => ({
  saidItHelped: saidItHelped.unsaid * eachIn(layout),
  higher: (PARTICIPANTS - saidItHelped.higher) * eachIn(layout),
});
export const WALLS = { wide: wallsIn('wide'), narrow: wallsIn('narrow') } as const;

const everyone = verdicts.map((_, person) => person);
const those = (...wanted: Verdict[]) => everyone.filter((person) => wanted.includes(verdicts[person]!));

/** Who's in each room, left to right. */
const ROOMS: Readonly<Record<Sorting, readonly (readonly number[])[]>> = {
  said: [those('unsaid'), those('notHigher', 'higher')],
  scored: [those('unsaid'), those('notHigher'), those('higher')],
};

const spotsAlong = (rooms: readonly (readonly number[])[], layout: Layout): readonly Point[] => {
  const { rows, inset } = SHAPES[layout];
  const each = eachIn(layout);
  const line = rooms.flat();
  return everyone.map((person): Point => {
    const place = line.indexOf(person);
    const room = rooms.find((people) => people.includes(person))!;
    const first = line.indexOf(room[0]!);
    const x = placeAlong(first * each, room.length * each, place - first, room.length, inset);
    return [x, rows[place % rows.length]!];
  });
};

const bySorting = (layout: Layout) => ({
  said: spotsAlong(ROOMS.said, layout),
  scored: spotsAlong(ROOMS.scored, layout),
});
/** Everyone's place, person by person. */
export const spotsIn: Readonly<Record<Layout, Readonly<Record<Sorting, readonly Point[]>>>> = {
  wide: bySorting('wide'),
  narrow: bySorting('narrow'),
};

/** Everyone, back row first, so people in front are drawn in front. */
export const drawingOrder = (sorting: Sorting, layout: Layout): readonly number[] => {
  const height = (person: number) => spotsIn[layout][sorting][person]![1];
  return [...everyone].sort((a, b) => height(a) - height(b));
};

/** Filled in: this person said the interactive version helped, or scored higher with it. */
export const isFilledIn = (sorting: Sorting, person: number): boolean =>
  (sorting === 'said' ? perceivedAccuracy : measuredAccuracy).better[person] === 1;
