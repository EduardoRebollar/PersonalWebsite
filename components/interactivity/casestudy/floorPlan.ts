import { measures, perceivedAccuracy, tally, type Measure, type Tally } from '@/content/data/interactivity/measures';
import type { Facing, Point } from './stride';

/* =============================================================================
   Where everyone stands on the floor of each measure, how they walk from one
   floor's places to the next, and what happens when a wall is pushed. Pure
   functions: the server draws the opening floor with these, and floorEngine.ts
   moves the walls and the people with the same numbers.
   ========================================================================== */

/** The version that came out better for the people inside, or neither. */
export type Room = 'static' | 'same' | 'interactive';

export type Spot = {
  /** Null: no usable timing, so this person isn't on the floor. */
  room: Room | null;
  at: Point;
  /** How many people stand between this person and the wall that can push them. */
  behind: number;
};

export type Floor = {
  measure: Measure;
  counts: Tally;
  /** The left edge of the second and the third room, where the two walls stand. */
  walls: Readonly<{ same: number; interactive: number }>;
  /** Everyone's place, person by person. */
  spots: readonly Spot[];
};

export const PLAN = { width: 1184, height: 266 } as const;
/** The gap people walk through in the walls between the rooms. */
export const GAP = { from: 114, to: 202 } as const;
/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.72;

/** People stand in three rows, back, front and middle in turn, so nobody hides a neighbor. */
const ROWS = [137, 253, 195] as const;
const rowOf = (place: number): number => ROWS[place % ROWS.length]!;

/** Alternate people look the other way, so the crowd isn't all facing one side. */
export const facingOf = (person: number): Facing => (person % 2 ? 1 : -1);

/** Everyone in one line, static first, then no difference, then interactive. Each room is as wide as its share of the line. */
function floorOf(measure: Measure): Floor {
  const { better } = measure;
  const counts = tally(measure);
  const { static: left, same: middle } = counts;
  const each = PLAN.width / counts.counted;
  const everyone = better.map((_, person) => person);
  const line = ([-1, 0, 1] as const).flatMap((side) => everyone.filter((person) => better[person] === side));

  const spots = everyone.map((person): Spot => {
    const place = line.indexOf(person);
    if (place < 0) return { room: null, at: [0, 0], behind: 0 };
    const at: Point = [(place + 0.5) * each, rowOf(place)];
    if (place < left) return { room: 'static', at, behind: left - 1 - place };
    if (place < left + middle) return { room: 'same', at, behind: 0 };
    return { room: 'interactive', at, behind: place - left - middle };
  });

  return { measure, counts, walls: { same: left * each, interactive: (left + middle) * each }, spots };
}

/** The building's floors, top to bottom. */
export const floors: readonly Floor[] = measures.map(floorOf);
/** The floor the page opens on. */
export const OPENS_ON = measures.indexOf(perceivedAccuracy);
export const openingFloor = floors[OPENS_ON]!;

/** Everyone, back row first, so people in front are drawn in front. */
export const drawingOrder = ({ spots }: Floor): readonly number[] =>
  spots
    .map(({ at: [, y] }, person) => ({ person, y }))
    .sort((a, b) => a.y - b.y)
    .map(({ person }) => person);

/* ---- From one floor to the next ---------------------------------------------------- */

/** How far down the plan people go through a gap. */
const THROUGH_GAP = 193;
/** For anything shorter, the sliding wall passes the person instead. */
const WORTH_THE_GAP = 60;

/** The corners of the way from `from` to a place on a floor: through the gap in each wall between them. */
export function wayTo({ counts, walls }: Floor, from: Point, to: Point): readonly Point[] {
  if (Math.abs(to[0] - from[0]) <= WORTH_THE_GAP) return [to];
  const gaps = (counts.same ? [walls.same, walls.interactive] : [walls.interactive])
    .filter((x) => (from[0] - x) * (to[0] - x) < 0)
    .map((x): Point => [x, THROUGH_GAP]);
  return [...(from[0] > to[0] ? gaps.reverse() : gaps), to];
}

/* ---- Pushing a wall ------------------------------------------------------------------ */

/** Someone's hands reach the wall from here. */
const ARMS_LENGTH = 25;
/** People crowd up in threes, one from each row, this far apart. */
const CROWDED = 27;
/** Space for the last three to stand against the outer wall. */
const LAST_ROW = 16;
/** Less than this isn't worth moving for. */
const NO_ROOM = 4;

const deep = (people: number): number => Math.floor(people / ROWS.length) * CROWDED;

/** How far the walls could go one way before the people behind them run out of floor. */
function roomToGive({ counts, walls }: Floor, way: number): number {
  const crowd = way > 0 ? counts.interactive : counts.static;
  const width = way > 0 ? PLAN.width - walls.interactive : walls.same;
  const room = width - Math.ceil(crowd / ROWS.length) * CROWDED - LAST_ROW;
  return room > NO_ROOM ? room : 0;
}

/** How far the walls give way to a push, both in units of the plan: less and less, as the people behind push back. */
export function giveWay(floor: Floor, push: number): number {
  const room = roomToGive(floor, push);
  return room && Math.sign(push) * room * (1 - Math.exp(-Math.abs(push) / room));
}

/** The push that holds the walls `by` units from their place. Undoes `giveWay`, to take hold of a wall that's moving. */
export function pushBehind(floor: Floor, by: number): number {
  const room = roomToGive(floor, by);
  return room && -Math.sign(by) * room * Math.log(1 - Math.min(0.999, Math.abs(by) / room));
}

/** Both walls move together. With nobody on the static side there's only one: the first room starts at the outer wall. */
export const pushedWalls = ({ counts, walls }: Floor, by: number): { same: number; interactive: number } => ({
  same: walls.same + (counts.static ? by : 0),
  interactive: walls.interactive + by,
});

/** Where someone stands while the walls are `by` units from their place, and whether one is up against them. */
export function pushed(floor: Floor, { room, at: [x], behind }: Spot, by: number): { x: number; leaning: boolean } {
  if (by === 0 || room === null) return { x, leaning: false };
  const walls = pushedWalls(floor, by);
  if (room === 'same') return { x: x + walls.same - floor.walls.same, leaning: false };
  const reach = ARMS_LENGTH + deep(behind);
  const limit = room === 'static' ? walls.same - reach : walls.interactive + reach;
  const pushedTo = room === 'static' ? Math.min(x, limit) : Math.max(x, limit);
  return { x: pushedTo, leaning: Math.abs(pushedTo - x) > 1 };
}
