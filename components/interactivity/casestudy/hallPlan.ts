import { results, timePerQuestion } from '@/content/data/interactivity/caseStudy';
import type { Point } from './stride';

/* =============================================================================
   Time per question as two hallways, one for each version. Pure functions: the
   server draws both people at the end with these, and hallEngine.ts walks them
   there with the same numbers. Times are the study's, in seconds.
   ========================================================================== */

export type Version = 'static' | 'interactive';

export const WIDTH = 1184;
export const HALL = 102;
/** Where each hallway starts, from the top. */
export const TOP = { static: 8, interactive: 138 } as const;
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.8;

const PER_SECOND = 12.3;
/** A time as a length of hallway. */
export const lengthOf = (seconds: number): number => Math.round(seconds * PER_SECOND);

/** Feet stand this far from the hallway's lower wall, and people start this far from its closed end. */
const FROM_WALL = 10;
const FROM_END = 30;
/** Ground covered in a second. Both walk at the longer hallway's pace, so neither is faster. */
const PACE = (lengthOf(timePerQuestion.interactive) - 2 * FROM_END) / timePerQuestion.interactive;

export const hasArrived = (version: Version, seconds: number): boolean => seconds >= timePerQuestion[version];

export const distanceBy = (version: Version, seconds: number): number =>
  Math.min(seconds, timePerQuestion[version]) * PACE;

export const placeAt = (version: Version, seconds: number): Point => [
  FROM_END + distanceBy(version, seconds),
  TOP[version] + HALL - FROM_WALL,
];

/** What the clock beside a hallway says. The interactive time is rounded, so it ends on "about". */
export const clockAt = (version: Version, seconds: number): string =>
  results.time.clock(
    Math.min(seconds, timePerQuestion[version]),
    version === 'interactive' && hasArrived(version, seconds),
  );
