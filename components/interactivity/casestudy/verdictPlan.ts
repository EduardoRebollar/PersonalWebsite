import {
  PARTICIPANTS,
  measuredAccuracy,
  perceivedAccuracy,
  saidItHelped,
  verdicts,
  type Verdict,
} from '@/content/data/interactivity/measures';
import type { Point } from './stride';

/* =============================================================================
   Where everyone stands in the Conclusions plan: sorted by what they said about
   their accuracy, then by what they scored as well. Pure functions: the server
   draws the first sorting with these, and verdictEngine.ts walks people to the
   second with the same numbers.
   ========================================================================== */

export type Sorting = 'said' | 'scored';

export const PLAN = { width: 1184, height: 306 } as const;
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.76;

/** Everyone gets the same width of floor, so each room is as wide as its share of the people. */
const EACH = PLAN.width / PARTICIPANTS;
/** People stand in three rows, back, front and middle in turn, so nobody hides a neighbor. */
const ROWS = [178, 294, 236] as const;

/** The wall beside the people who didn't say it helped, and the one that comes in between the two kinds who did. */
export const WALLS = {
  saidItHelped: saidItHelped.unsaid * EACH,
  higher: (PARTICIPANTS - saidItHelped.higher) * EACH,
} as const;

const everyone = verdicts.map((_, person) => person);
const those = (...wanted: Verdict[]) => everyone.filter((person) => wanted.includes(verdicts[person]!));

/** Everyone in one line, left to right. */
const LINES: Readonly<Record<Sorting, readonly number[]>> = {
  said: [...those('unsaid'), ...those('notHigher', 'higher')],
  scored: [...those('unsaid'), ...those('notHigher'), ...those('higher')],
};

const spotsAlong = (line: readonly number[]): readonly Point[] =>
  everyone.map((person): Point => {
    const place = line.indexOf(person);
    return [(place + 0.5) * EACH, ROWS[place % ROWS.length]!];
  });

/** Everyone's place, person by person. */
export const spotsBy: Readonly<Record<Sorting, readonly Point[]>> = {
  said: spotsAlong(LINES.said),
  scored: spotsAlong(LINES.scored),
};

/** Everyone, back row first, so people in front are drawn in front. */
export const drawingOrder = (sorting: Sorting): readonly number[] => {
  const height = (person: number) => spotsBy[sorting][person]![1];
  return [...everyone].sort((a, b) => height(a) - height(b));
};

/** Filled in: this person said the interactive version helped, or scored higher with it. */
export const isFilledIn = (sorting: Sorting, person: number): boolean =>
  (sorting === 'said' ? perceivedAccuracy : measuredAccuracy).better[person] === 1;
