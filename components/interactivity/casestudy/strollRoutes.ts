import type { Point } from './stride';

/* =============================================================================
   Where the strollers walk: the empty strips along the inner walls, the margin
   left of the building, and the pavement. None of them holds any text. Keep it
   that way.

   Measured from the page, in pixels from its top left corner, so the routes
   follow the layout. Across, everything hangs off the building's outer edges
   and the right edge of the text inside, which moves with the rooms' padding.
   ========================================================================== */

/** From the right edge of the text to someone walking between it and the wall. */
const BESIDE_TEXT = 24;
/** From the building's left edge to someone walking inside it, past a door leaf. */
const LEFT_STRIP = 35;
/** From the building's left edge to someone walking past it outside. */
const OUTSIDE = 32;
/** Two ways along the pavement, from its top edge. The tallest head stays just under the links' yellow lines. */
const LANES = [288, 292] as const;
/** How far past the edge of the page someone has gone once nobody can see them. */
const PAST_EDGE = 40;

export type StrollRoute = {
  /** Where their feet go. */
  corners: readonly Point[];
  indoors: boolean;
  /** How much of the route has to be on screen before anyone sets off, in pixels. */
  showing: number;
  /** Seconds before the first person sets off, once the route is on screen. */
  firstWait: number;
};

const INDOORS = { indoors: true, showing: 90, firstWait: 0.9 } as const;
/** The pavement is at the very end of the page, and their feet are all that has to show. */
const PAVEMENT = { indoors: false, showing: 4 } as const;

export function measureRoutes(page: HTMLElement): StrollRoute[] {
  const origin = page.getBoundingClientRect();
  const box = (selector: string, which = 0) => {
    const el = page.querySelectorAll(selector)[which];
    if (!el) throw new Error(`The strollers can't find ${selector}, number ${which}`);
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return {
      left: left - origin.left,
      right: right - origin.left,
      top: top - origin.top,
      bottom: bottom - origin.top,
    };
  };

  const house = box('.bp-house');
  const plate = box('.bp-plate');
  /** Where the text and drawings of every room end. */
  const drawings = plate.right;
  const right = drawings + BESIDE_TEXT;
  const left = house.left + LEFT_STRIP;
  const outside = house.left - OUTSIDE;
  const west = -PAST_EDGE;
  const east = origin.width + PAST_EDGE;

  const title = box('.bp-wall--title');
  const chart = box('.bp-wall--chart');
  const measures = box('.bp-floor-plan');
  const confidence = box('.bp-door svg', 2);
  const charts = box('.bp-cells');
  const verdict = box('.bp-verdict .bp-draw');
  const keys = box('.bp-wall--keys');
  const toMeasures = box('.bp-doorway', 2);
  const outdoors = box('.bp-doorway', 6);
  const street = box('.bp-street').top;
  const links = box('.bp-ways').right;
  /** The middle of the way out, and of the path behind it. */
  const path = (outdoors.left + outdoors.right) / 2;

  // They set off from behind one drawing and end behind another. Everything in a room is painted over them.
  return [
    {
      ...INDOORS,
      corners: [
        [right, title.bottom + 8],
        [right, chart.top + 64],
      ],
    },
    {
      // Through the only door on the left, a little to the right to clear its leaf.
      ...INDOORS,
      corners: [
        [left, chart.bottom + 8],
        [left, toMeasures.top - 50],
        [left + 5, toMeasures.top - 10],
        [left + 5, toMeasures.top + 124],
        [left, toMeasures.top + 160],
        [left, measures.top - 10],
        [left + 60, measures.top + 110],
      ],
    },
    {
      ...INDOORS,
      corners: [
        [drawings - 22, measures.bottom - 60],
        [right, measures.bottom + 24],
        [right, confidence.top - 14],
        [drawings - 37, confidence.top + 80],
      ],
    },
    {
      ...INDOORS,
      corners: [
        [drawings - 42, confidence.bottom - 50],
        [right, confidence.bottom + 26],
        [right, charts.top + 64],
      ],
    },
    {
      ...INDOORS,
      corners: [
        [right, charts.bottom - 10],
        // Past the buttons over the drawing first, then behind it.
        [right, verdict.top + 14],
        [drawings - 32, verdict.top + 80],
      ],
    },
    {
      // Out of the last door and down the path, then around the links on the pavement.
      ...INDOORS,
      corners: [
        [drawings - 22, keys.bottom - 34],
        [right, keys.bottom + 44],
        [right, plate.bottom + 26],
        [right - 30, outdoors.top - 6],
        [path, outdoors.top - 6],
        [path + 2, street + 150],
        [path + 40, street + 184],
        [links + 28, street + 184],
        [links + 96, street + 286],
        [east, street + 286],
      ],
    },
    {
      indoors: false,
      showing: 90,
      firstWait: 3.2,
      corners: [
        [outside, title.top + 6],
        [outside, street + 250],
        [outside - 72, street + 286],
        [west, street + 286],
      ],
    },
    {
      ...PAVEMENT,
      firstWait: 0.5,
      corners: [
        [west, street + LANES[0]],
        [east, street + LANES[0]],
      ],
    },
    {
      ...PAVEMENT,
      firstWait: 6.5,
      corners: [
        [east, street + LANES[1]],
        [west, street + LANES[1]],
      ],
    },
  ];
}
