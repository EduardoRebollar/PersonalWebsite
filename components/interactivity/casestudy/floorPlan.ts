import { measures, perceivedAccuracy, tally, type Measure, type Tally } from '@/content/data/interactivity/measures';
import type { Layout } from './layout';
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

type Shape = {
  width: number;
  height: number;
  /** The gap people walk through in the walls between the rooms, and how far down the plan they go through it. */
  gap: { from: number; to: number; through: number };
  /** People stand in rows, and take them in this order, so nobody hides a neighbor. */
  rows: readonly number[];
  /** A room is never narrower than this, or the one person in it would stand in the walls. */
  least: number;
  /** People keep this far from the walls of their room. */
  inset: number;
  /** For any walk shorter than this, the sliding wall passes the person instead. */
  worthTheGap: number;
  /** One press of an arrow key pushes the wall this far. */
  keyPush: number;
  /** Where the counts stand: from the outer wall, from the middle room's wall, and from the wall at the end. */
  countAt: { static: number; same: number; interactive: number };
};

/** The plan, and the taller one for a narrow room, with five rows instead of three. */
export const SHAPES: Readonly<Record<Layout, Shape>> = {
  wide: {
    width: 1184,
    height: 266,
    gap: { from: 114, to: 202, through: 193 },
    rows: [137, 253, 195],
    least: 0,
    inset: 0,
    worthTheGap: 60,
    keyPush: 60,
    countAt: { static: 16, same: 18, interactive: 18 },
  },
  narrow: {
    width: 600,
    height: 440,
    gap: { from: 196, to: 296, through: 285 },
    rows: [138, 354, 210, 426, 282],
    least: 46,
    inset: 9,
    worthTheGap: 40,
    keyPush: 34,
    countAt: { static: 14, same: 14, interactive: 15 },
  },
};

export type Floor = {
  shape: Shape;
  measure: Measure;
  counts: Tally;
  /** The left edge of the second and the third room, where the two walls stand. */
  walls: Readonly<{ same: number; interactive: number }>;
  /** Everyone's place, person by person. */
  spots: readonly Spot[];
};

/** How large people are drawn, 1 being 100 units tall. */
export const PERSON_SIZE = 0.72;

/** The line the counts are written on. */
export const COUNT_Y = 53;

/** A room is a square of 1 by 1, stretched from its wall to the end of the plan. The next room covers the rest. */
export const roomTransform = (from: number, { width, height }: Shape): string =>
  `translate(${from.toFixed(1)} 0) scale(${(width - from).toFixed(1)} ${height})`;
/** The same for a stylesheet, where lengths have units. */
export const roomStyle = (from: number, { width, height }: Shape): string =>
  `translate(${from.toFixed(1)}px, 0px) scale(${(width - from).toFixed(1)}, ${height})`;

/** Alternate people look the other way, so the crowd isn't all facing one side. */
export const facingOf = (person: number): Facing => (person % 2 ? 1 : -1);

/** How wide each room is: its share of the people, once the smallest rooms have the least they need. */
function widthsOf({ static: left, same, interactive, counted }: Tally, { width, least }: Shape): number[] {
  const rooms = [left, same, interactive];
  const isSmall = (people: number) => people > 0 && (people / counted) * width < least;
  const small = rooms.filter(isSmall);
  const crowded = counted - small.reduce((sum, people) => sum + people, 0);
  const each = (width - small.length * least) / crowded;
  return rooms.map((people) => (isSmall(people) ? least : people * each));
}

/** Where the `i`th of `people` stands along a room: next to each other in equal places, clear of its walls. */
export const placeAlong = (from: number, width: number, i: number, people: number, inset: number): number =>
  from + inset + ((i + 0.5) / people) * (width - 2 * inset);

/** Everyone in one line, static first, then no difference, then interactive. */
function floorOf(measure: Measure, shape: Shape): Floor {
  const { better } = measure;
  const counts = tally(measure);
  const { static: left, same: middle, interactive: right } = counts;
  const [leftWidth, middleWidth, rightWidth] = widthsOf(counts, shape) as [number, number, number];
  const walls = { same: leftWidth, interactive: leftWidth + middleWidth };
  const along = (from: number, width: number, i: number, people: number): number =>
    placeAlong(from, width, i, people, shape.inset);
  const everyone = better.map((_, person) => person);
  const line = ([-1, 0, 1] as const).flatMap((side) => everyone.filter((person) => better[person] === side));

  const spots = everyone.map((person): Spot => {
    const place = line.indexOf(person);
    if (place < 0) return { room: null, at: [0, 0], behind: 0 };
    const y = shape.rows[place % shape.rows.length]!;
    if (place < left) {
      return { room: 'static', at: [along(0, leftWidth, place, left), y], behind: left - 1 - place };
    }
    const inMiddle = place - left;
    if (inMiddle < middle) {
      return { room: 'same', at: [along(walls.same, middleWidth, inMiddle, middle), y], behind: 0 };
    }
    const behind = inMiddle - middle;
    return { room: 'interactive', at: [along(walls.interactive, rightWidth, behind, right), y], behind };
  });

  return { shape, measure, counts, walls, spots };
}

/** The building's floors, top to bottom, in either layout. */
export const floorsIn: Readonly<Record<Layout, readonly Floor[]>> = {
  wide: measures.map((measure) => floorOf(measure, SHAPES.wide)),
  narrow: measures.map((measure) => floorOf(measure, SHAPES.narrow)),
};
/** The floor the page opens on. */
export const OPENS_ON = measures.indexOf(perceivedAccuracy);

/** Everyone, back row first, so people in front are drawn in front. */
export const drawingOrder = ({ spots }: Floor): readonly number[] =>
  spots
    .map(({ at: [, y] }, person) => ({ person, y }))
    .sort((a, b) => a.y - b.y)
    .map(({ person }) => person);

/* ---- From one floor to the next ---------------------------------------------------- */

/** The corners of the way from `from` to a place on a floor: through the gap in each wall between them. */
export function wayTo({ shape, counts, walls }: Floor, from: Point, to: Point): readonly Point[] {
  if (Math.abs(to[0] - from[0]) <= shape.worthTheGap) return [to];
  const gaps = (counts.same ? [walls.same, walls.interactive] : [walls.interactive])
    .filter((x) => (from[0] - x) * (to[0] - x) < 0)
    .map((x): Point => [x, shape.gap.through]);
  return [...(from[0] > to[0] ? gaps.reverse() : gaps), to];
}

/* ---- Pushing a wall ------------------------------------------------------------------ */

/** Someone's hands reach the wall from here. */
const ARMS_LENGTH = 25;
/** People crowd up in groups, one from each row, this far apart. */
const CROWDED = 27;
/** Space for the last group to stand against the outer wall. */
const LAST_ROW = 16;
/** Less than this isn't worth moving for. */
const NO_ROOM = 4;

const deep = (people: number, { rows }: Shape): number => Math.floor(people / rows.length) * CROWDED;

/** How far the walls could go one way before the people behind them run out of floor. */
function roomToGive({ shape, counts, walls }: Floor, way: number): number {
  const crowd = way > 0 ? counts.interactive : counts.static;
  const width = way > 0 ? shape.width - walls.interactive : walls.same;
  const room = width - Math.ceil(crowd / shape.rows.length) * CROWDED - LAST_ROW;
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
  const reach = ARMS_LENGTH + deep(behind, floor.shape);
  const limit = room === 'static' ? walls.same - reach : walls.interactive + reach;
  const pushedTo = room === 'static' ? Math.min(x, limit) : Math.max(x, limit);
  return { x: pushedTo, leaning: Math.abs(pushedTo - x) > 1 };
}
