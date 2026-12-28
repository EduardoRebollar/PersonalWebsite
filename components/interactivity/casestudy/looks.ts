import type { Joints } from './stride';

/* =============================================================================
   What the people in the blueprint look like. Everyone gets their own mix of
   hair, clothes and stance, so a crowd looks like a crowd. It's decoration: it
   says nothing about who took part. Drawn by People.tsx, 100 units tall with
   the feet at 0,0.
   ========================================================================== */

/** A shade of blue, 0 the lightest. Only shows once a person is filled in. */
export type Tone = 0 | 1 | 2 | 3;
export type HairStyle =
  | 'short' | 'fade' | 'beard' | 'bald' | 'bob' | 'long' | 'wavy' | 'bun' | 'pony' | 'curly' | 'cap' | 'scarf';
export type TopStyle = 'tee' | 'stripe' | 'shirt' | 'hoodie' | 'coat';
export type BottomStyle = 'pants' | 'shorts' | 'skirt';
export type ArmStyle = 'down' | 'hip' | 'wave' | 'phone' | 'book' | 'cross';

export type Look = {
  hair: HairStyle;
  hairTone: Tone;
  top: TopStyle;
  topTone: Tone;
  bottom: BottomStyle;
  bottomTone: Tone;
  /** How they hold their arms standing up. */
  arms: ArmStyle;
  glasses: boolean;
};

type LookRow = readonly [HairStyle, Tone, TopStyle, Tone, BottomStyle, Tone, ArmStyle, 'glasses'?];

const LOOKS: readonly LookRow[] = [
  ['short', 3, 'tee', 0, 'pants', 2, 'down'],
  ['long', 2, 'coat', 1, 'pants', 3, 'hip'],
  ['curly', 3, 'hoodie', 2, 'pants', 0, 'phone'],
  ['bob', 3, 'tee', 1, 'skirt', 2, 'down'],
  ['cap', 1, 'tee', 2, 'shorts', 1, 'hip'],
  ['bun', 3, 'stripe', 0, 'pants', 3, 'cross'],
  ['beard', 2, 'shirt', 1, 'pants', 3, 'cross'],
  ['pony', 1, 'hoodie', 0, 'skirt', 3, 'phone'],
  ['scarf', 2, 'coat', 0, 'skirt', 1, 'down'],
  ['fade', 3, 'stripe', 1, 'pants', 2, 'wave'],
  ['wavy', 3, 'shirt', 0, 'shorts', 2, 'hip'],
  ['short', 1, 'coat', 2, 'pants', 0, 'book'],
  ['bob', 1, 'stripe', 0, 'pants', 2, 'book', 'glasses'],
  ['bald', 0, 'shirt', 2, 'pants', 1, 'down', 'glasses'],
];
/** Past the fourteen looks, the same heads and clothes come round again with other arms. */
const ARMS_AGAIN = ['book', 'down', 'hip'] as const;

/** The look of person `k`. Steps through the list by fives, so neighbors never match. */
export function lookOf(k: number): Look {
  const [hair, hairTone, top, topTone, bottom, bottomTone, arms, extra] = LOOKS[(k * 5) % LOOKS.length]!;
  const again = k >= LOOKS.length;
  return {
    hair,
    hairTone,
    top,
    topTone,
    bottom,
    bottomTone,
    arms: again ? ARMS_AGAIN[k % 3]! : arms,
    glasses: extra === 'glasses' || (again && k % 4 === 1),
  };
}

type HairDrawing = {
  /** Behind the head, seen from the front. */
  behind?: string;
  /** Over the head, seen from the front. */
  front: string | null;
  beard?: string;
  /** From the side, facing right. */
  side: string | null;
  sideBeard?: string;
  /** From behind. Empty: a bare head. */
  back: readonly string[];
};

/* Drawn the same more than once. */
const CROPPED =
  'M-8.8 -86Q-10 -100.5 0 -100.5Q10 -100.5 8.8 -86Q7 -82 0 -81.5Q-7 -82 -8.8 -86Z';
const BUN =
  'M-5 -101A5.2 5.2 0 1 0 5.2 -101A5.2 5.2 0 1 0 -5 -101Z';
const CURLS =
  'M-10 -84Q-15 -86 -13 -91Q-15.5 -96 -10.5 -99Q-9.5 -104 -4 -103Q0 -106 4 -103Q9.5 -104 10.5 -99Q15.5 -96 13 -91Q15 -86 10 -84Q7 -82 0 -82Q-7 -82 -10 -84Z';
const HEADSCARF =
  'M-10 -84Q-11.5 -101.5 0 -101.5Q11.5 -101.5 10 -84Q10.5 -77 13 -73Q7 -67.5 0 -67.5Q-7 -67.5 -13 -73Q-10.5 -77 -10 -84Z';

export const HAIR: Readonly<Record<HairStyle, HairDrawing>> = {
  short: {
    front: 'M-8.3 -88Q-10 -100.5 1 -100Q10 -99.5 8.3 -88Q7.5 -93 4 -95Q-3 -93.5 -6 -95Q-7.8 -92 -8.3 -88Z',
    side: 'M8.5 -93Q9 -100 0 -100.5Q-9.5 -100 -9 -89Q-8.5 -84.5 -5 -83.5Q-4 -89 -1.5 -90.5Q0 -94 8.5 -93Z',
    back: [CROPPED],
  },
  fade: {
    front: 'M-8.1 -88.5Q-9 -101 -5 -101.5H5Q9 -101 8.1 -88.5Q7 -93.5 5 -94.8H-5Q-7 -93.5 -8.1 -88.5Z',
    side: 'M8.2 -94.5Q9 -101.5 5 -101.5H-4Q-9.5 -101 -8.8 -88Q-7.5 -85 -5 -85Q-4 -90 -1.5 -91.5Q1 -94.5 8.2 -94.5Z',
    back: [CROPPED],
  },
  beard: {
    front: 'M-8.3 -88Q-10 -100.5 0 -100.2Q10 -100.5 8.3 -88Q7.5 -94 3 -95.5Q-5 -94.5 -8.3 -88Z',
    beard: 'M-8 -90Q-9 -77.8 0 -77.6Q9 -77.8 8 -90Q5.8 -87 5 -83.5Q3 -81.2 0 -81.2Q-3 -81.2 -5 -83.5Q-5.8 -87 -8 -90Z',
    side: 'M8.5 -93.5Q9 -100.5 0 -100.5Q-9.5 -100 -9 -89Q-8.5 -84.5 -5 -83.5Q-4 -89 -1.5 -90.5Q0 -94.5 8.5 -93.5Z',
    sideBeard: 'M-4 -89Q-3.5 -77.5 5 -78Q8.8 -78.5 8.4 -82Q4.5 -81.5 2.8 -84Q1.5 -87.5 -4 -89Z',
    back: [CROPPED],
  },
  bald: {
    front: null,
    beard: 'M-8 -88Q-9 -77.8 0 -77.6Q9 -77.8 8 -88Q5.8 -86 5 -83.5Q3 -81.2 0 -81.2Q-3 -81.2 -5 -83.5Q-5.8 -86 -8 -88Z',
    side: null,
    sideBeard: 'M-4 -87.5Q-3.5 -77.5 5 -78Q8.8 -78.5 8.4 -82Q4.5 -81.5 2.8 -83.5Q1.5 -86.5 -4 -87.5Z',
    back: [],
  },
  bob: {
    behind: 'M-10.5 -79Q-12.5 -101 0 -100.8Q12.5 -101 10.5 -79Q5 -76.5 0 -78Q-5 -76.5 -10.5 -79Z',
    front: 'M-8.5 -87Q-9.5 -99 0 -99Q9.5 -99 8.5 -87Q7 -93.5 0 -94Q-7 -93.5 -8.5 -87Z',
    side: 'M8.5 -92.5Q9 -100.8 0 -100.8Q-11 -100 -10.5 -87Q-11 -79 -7 -78Q-1 -77.5 0 -81Q0 -90 8.5 -92.5Z',
    back: ['M-10.5 -79Q-12.5 -101 0 -100.8Q12.5 -101 10.5 -79Q5 -76.5 0 -76.5Q-5 -76.5 -10.5 -79Z'],
  },
  long: {
    behind: 'M-11 -66Q-14 -101 0 -100.8Q14 -101 11 -66Q7 -63.5 5 -66V-78H-5V-66Q-7 -63.5 -11 -66Z',
    front: 'M-8.5 -84Q-9.5 -99 0 -99Q9.5 -99 8.5 -84Q8 -93 1 -96Q-7 -93 -8.5 -84Z',
    side: 'M8.5 -93Q9 -100.8 0 -100.8Q-11 -100 -10.5 -87Q-13 -72 -10 -64Q-5 -62 -2.5 -66Q-2 -86 1 -91Q4 -93 8.5 -93Z',
    back: ['M-11 -64Q-14 -101 0 -100.8Q14 -101 11 -64Q5 -60.5 0 -61Q-5 -60.5 -11 -64Z'],
  },
  wavy: {
    behind: 'M-10.5 -70Q-14.5 -76 -12 -82Q-14 -90 -10 -96Q-6 -102 0 -101Q6 -102 10 -96Q14 -90 12 -82Q14.5 -76 10.5 -70Q7 -69 5.5 -72L-5.5 -72Q-7 -69 -10.5 -70Z',
    front: 'M-8.5 -86Q-10 -99.5 0 -99Q10 -99.5 8.5 -86Q8 -92 4 -95.5Q-1 -93.3 -6.3 -92.3Q-8 -90 -8.5 -86Z',
    side: 'M8.5 -93Q9 -101 0 -101Q-11 -100 -11 -90Q-14 -84 -11.5 -79Q-13.5 -73 -9.5 -69.5Q-4 -69 -2 -73Q-1.5 -86 1 -91Q4 -93 8.5 -93Z',
    back: ['M-10.5 -69Q-14.5 -76 -12 -82Q-14 -90 -10 -96Q-6 -102 0 -101Q6 -102 10 -96Q14 -90 12 -82Q14.5 -76 10.5 -69Q5 -66 0 -67Q-5 -66 -10.5 -69Z'],
  },
  bun: {
    behind: BUN,
    front: 'M-8.3 -87Q-9.5 -99.8 0 -99.8Q9.5 -99.8 8.3 -87Q6.5 -94.5 0 -95Q-6.5 -94.5 -8.3 -87Z',
    side: 'M8.5 -93Q8.5 -100 0 -100Q-9 -99.5 -8.8 -89Q-8 -84.5 -5 -84Q-3 -89.5 0 -91.5Q4 -93.5 8.5 -93ZM-13.5 -98A4.8 4.8 0 1 0 -4 -98A4.8 4.8 0 1 0 -13.5 -98Z',
    back: [BUN, CROPPED],
  },
  pony: {
    behind: 'M7 -96Q15 -94 13.5 -83Q13 -76 9.5 -73Q10.5 -84 7 -90Z',
    front: 'M-8.3 -87Q-9.5 -100 0 -100Q9.5 -100 8.3 -87Q7 -94 1.5 -96Q-6 -94 -8.3 -87Z',
    side: 'M8.5 -93Q8.5 -100 0 -100Q-9 -99.5 -8.8 -89Q-8 -84.5 -5 -84Q-3 -89.5 0 -91.5Q4 -93.5 8.5 -93ZM-7.5 -96Q-17 -96 -16.5 -84Q-16.5 -77 -13 -73.5Q-13 -84 -8 -89Z',
    back: ['M-8.8 -86Q-10 -100.5 0 -100.5Q10 -100.5 8.8 -86Q7 -82 0 -81.5Q-7 -82 -8.8 -86ZM3.5 -92Q5.5 -78 2 -68Q0 -66 -2 -68Q-5.5 -78 -3.5 -92Z'],
  },
  curly: {
    behind: CURLS,
    front: 'M-8.5 -89Q-9 -97 -4 -96Q0 -99 4 -96Q9 -97 8.5 -89Q9 -100 0 -100.5Q-9 -100 -8.5 -89Z',
    side: 'M8.5 -92Q13 -97 8 -100Q7 -104.5 2 -103Q-3 -106 -6 -102.5Q-12 -102.5 -11.5 -97Q-15.5 -93 -12.5 -89Q-13.5 -84 -8.5 -83Q-5 -81 -3.5 -84Q-3 -90 0 -91Q4 -93 8.5 -92Z',
    back: [CURLS],
  },
  cap: {
    front: 'M-9 -91.5Q-9.5 -101.5 0 -101.5Q9.5 -101.5 9 -91.5Q0 -95 -9 -91.5ZM-9.5 -91Q0 -95.5 9.5 -91Q6 -88.5 0 -89.5Q-6 -88.5 -9.5 -91Z',
    side: 'M8 -92.5Q8.5 -101.5 0 -101.5Q-9.5 -101 -9 -91.5ZM2 -92.5H15Q16 -90.8 13.5 -90.5L2 -90.5Z',
    back: ['M-9 -88Q-9.5 -101.5 0 -101.5Q9.5 -101.5 9 -88Q0 -85.5 -9 -88ZM-7.5 -87.5Q0 -85 7.5 -87.5Q6.5 -81.5 0 -81Q-6.5 -81.5 -7.5 -87.5Z'],
  },
  scarf: {
    behind: HEADSCARF,
    front: 'M-8 -86Q-9 -99 0 -99Q9 -99 8 -86Q7.5 -94.5 0 -95Q-7.5 -94.5 -8 -86Z',
    side: 'M8.5 -93.5Q8.5 -101.5 0 -101.5Q-10.5 -101 -10 -88Q-10 -78 -9 -72Q-1 -67 6 -71Q6 -78 4 -80Q0 -90 8.5 -93.5Z',
    back: [HEADSCARF],
  },
};

/** Standing arms, from shoulder to elbow to hand: the one on the left of the drawing, then the right. */
export const ARMS: Readonly<Record<ArmStyle, readonly [Joints, Joints]>> = {
  down: [
    [[-11.5, -72], [-14.5, -59], [-13.5, -46]],
    [[11.5, -72], [14.5, -59], [13.5, -46]],
  ],
  hip: [
    [[-11.5, -72], [-14.5, -59], [-13.5, -46]],
    [[11.5, -72], [19.5, -61], [10.5, -53]],
  ],
  phone: [
    [[-11.5, -72], [-14.5, -59], [-13.5, -46]],
    [[11.5, -72], [15, -60], [6, -66]],
  ],
  cross: [
    [[-11.5, -72], [-14, -61], [2, -63]],
    [[11.5, -72], [14, -60], [-3, -60]],
  ],
  wave: [
    [[-11.5, -72], [-14.5, -59], [-13.5, -46]],
    [[11.5, -72], [19, -78], [20.5, -92]],
  ],
  book: [
    [[-11.5, -72], [-14.5, -60], [-4, -57]],
    [[11.5, -72], [14.5, -60], [4, -57]],
  ],
};
