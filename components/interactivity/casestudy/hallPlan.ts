import { results, timePerQuestion } from '@/content/data/interactivity/caseStudy';
import type { Layout } from './layout';
import type { Point } from './stride';

/* =============================================================================
   Time per question as two hallways, one for each version. Pure functions: the
   server draws both people at the end with these, and hallEngine.ts walks them
   there with the same numbers. Times are the study's, in seconds.
   ========================================================================== */

export type Version = 'static' | 'interactive';

type Plan = {
  width: number;
  height: number;
  /** How deep each hallway is, and where it starts from the top. */
  hall: number;
  top: Readonly<Record<Version, number>>;
  perSecond: number;
  /** How large people are drawn, 1 being 100 units tall. */
  personSize: number;
};

/** In a narrow room the hallways are shorter for their depth, with each one's time over it. */
export const PLANS: Readonly<Record<Layout, Plan>> = {
  wide: {
    width: 1184,
    height: 278,
    hall: 102,
    top: { static: 8, interactive: 138 },
    perSecond: 12.3,
    personSize: 0.8,
  },
  narrow: {
    width: 600,
    height: 486,
    hall: 124,
    top: { static: 46, interactive: 248 },
    perSecond: 7.6,
    personSize: 0.98,
  },
};

/** A time as a length of hallway. */
export const lengthOf = (seconds: number, layout: Layout): number => Math.round(seconds * PLANS[layout].perSecond);

/** Feet stand this far from the hallway's lower wall, and people start this far from its closed end. */
const FROM_WALL = 10;
const FROM_END = 30;
/** Ground covered in a second. Both walk at the longer hallway's pace, so neither is faster. */
const paceIn = (layout: Layout): number =>
  (lengthOf(timePerQuestion.interactive, layout) - 2 * FROM_END) / timePerQuestion.interactive;

export const hasArrived = (version: Version, seconds: number): boolean => seconds >= timePerQuestion[version];

export const distanceBy = (version: Version, seconds: number, layout: Layout): number =>
  Math.min(seconds, timePerQuestion[version]) * paceIn(layout);

export const placeAt = (version: Version, seconds: number, layout: Layout): Point => [
  FROM_END + distanceBy(version, seconds, layout),
  PLANS[layout].top[version] + PLANS[layout].hall - FROM_WALL,
];

/** What the clock beside a hallway says. The interactive time is rounded, so it ends on "about". */
export const clockAt = (version: Version, seconds: number): string =>
  results.time.clock(
    Math.min(seconds, timePerQuestion[version]),
    version === 'interactive' && hasArrived(version, seconds),
  );
