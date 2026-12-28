/* =============================================================================
   Seventeen measures from the same 24 people, and which version each of them
   started with. For every measure: did the interactive or the static version
   come out better for each person?

   From the project's public, de-identified release (data/release, CC BY 4.0).
   Participant numbers are left out and the order is shuffled. Person k is the
   same person in every list here, so the crowd can move from one measure to the
   next, but nobody can be matched to the study. Keep it that way: never add
   IDs, and never label or single out a person on the page.
   ========================================================================== */

/** Which version came out better for one person. Null: no usable timing. */
export type Better = 1 | 0 | -1 | null;
export type Measure = {
  /** Something people said in the survey, or something the study measured. */
  kind: 'survey' | 'outcome';
  name: string;
  /** The survey statement or scoring rule. */
  definition: string;
  /** One value per person: 1 interactive, 0 no difference, -1 static. */
  better: readonly Better[];
};

export const PARTICIPANTS = 24;

/** Eleven survey responses, then six outcome measures: the building's floors, top to bottom. */
export const measures: readonly Measure[] = [
  {
    kind: 'survey',
    name: 'Ease of comparing countries',
    definition: '“It was easy to compare countries with each other.” Agreement, 1 to 7.',
    better: [1, -1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Speed of finding information',
    definition: '“I could quickly find the information I needed.” Agreement, 1 to 7.',
    better: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Preferred version',
    definition: '“Which charts did you prefer using?” Asked after both versions.',
    better: [1, 1, 1, -1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Ease of understanding charts',
    definition: '“The charts were easy to understand.” Agreement, 1 to 7.',
    better: [1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Precision of reading values',
    definition: '“I could read values from the charts as precisely as the questions required.” Agreement, 1 to 7.',
    better: [0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Mental effort (survey item)',
    definition: '“Answering the questions took a lot of mental effort.” Agreement, 1 to 7. Lower is better.',
    better: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Ease of seeing rises and falls',
    definition: '“It was easy to see where coverage increased or decreased.” Agreement, 1 to 7.',
    better: [0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Perceived accuracy',
    definition: '“Which charts helped you answer more accurately?” Asked after both versions.',
    better: [1, 1, 1, -1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Frustration',
    definition: '“I felt frustrated while answering the questions.” Agreement, 1 to 7. Lower is better.',
    better: [0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Confidence in answers',
    definition: '“I am confident that my answers in this part were correct.” Agreement, 1 to 7.',
    better: [-1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
  },
  {
    kind: 'survey',
    name: 'Feeling rushed',
    definition: '“I felt rushed while answering the questions.” Agreement, 1 to 7. Lower is better.',
    better: [0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1],
  },
  {
    kind: 'outcome',
    name: 'Mental effort (Paas scale)',
    definition: 'RQ3. Effort invested, rated 1 to 9 on the Paas scale. Lower is better.',
    better: [0, 1, 0, 0, 1, 0, 1, -1, 1, 0, 1, -1, -1, 1, 0, -1, 1, 1, -1, 0, 1, 1, 1, -1],
  },
  {
    kind: 'outcome',
    name: 'Reasoning depth',
    definition: 'RQ2. Each justification scores 0 to 2: one point for citing a value, one for comparing countries. Graded blind to version.',
    better: [0, 0, -1, 0, 1, 0, -1, -1, 1, 1, 1, 1, 1, -1, 1, 1, 1, -1, -1, 0, 1, 1, 1, -1],
  },
  {
    kind: 'outcome',
    name: 'Citing values',
    definition: 'Share of justifications that cite a value.',
    better: [1, 0, 0, -1, 1, 0, 1, 0, 1, 0, 0, 1, 1, -1, 1, 0, 1, -1, 0, 1, 0, 0, 1, -1],
  },
  {
    kind: 'outcome',
    name: 'Accuracy',
    definition: 'RQ1. Questions correct, out of 6.',
    better: [0, 0, 1, -1, 0, 0, 1, 0, 1, 0, 0, -1, 1, 1, 0, -1, 1, -1, -1, 0, 0, 0, 1, 1],
  },
  {
    kind: 'outcome',
    name: 'Comparing countries',
    definition: 'Share of justifications that compare countries.',
    better: [-1, 0, -1, 1, -1, 0, -1, -1, 0, 1, 1, 1, 1, -1, 0, 1, 1, -1, -1, -1, 1, 1, 0, -1],
  },
  {
    kind: 'outcome',
    name: 'Time per question',
    definition: 'Time on task. Faster is better.',
    better: [-1, -1, 1, -1, -1, -1, -1, -1, -1, -1, null, -1, 1, -1, -1, -1, 1, 1, 1, -1, -1, -1, -1, 1],
  },
];

/** The version each person started with. Everyone then used the other one. */
export const startedWith: readonly ('static' | 'interactive')[] = [
  'interactive', 'static', 'static', 'interactive',
  'interactive', 'interactive', 'interactive', 'interactive',
  'static', 'interactive', 'static', 'interactive',
  'static', 'interactive', 'interactive', 'static',
  'static', 'static', 'static', 'static',
  'static', 'interactive', 'interactive', 'static',
];

/* ---- Counting -------------------------------------------------------------------- */

export type Tally = { interactive: number; same: number; static: number; counted: number };

/** How many people did better with each version. `counted` leaves out anyone without a usable timing. */
export function tally({ better }: Measure): Tally {
  const count = (v: Better) => better.filter((b) => b === v).length;
  const t = { interactive: count(1), same: count(0), static: count(-1) };
  return { ...t, counted: t.interactive + t.same + t.static };
}

function measureNamed(name: string): Measure {
  const found = measures.find((m) => m.name === name);
  if (!found) throw new Error(`measures.ts: no measure named “${name}”`);
  return found;
}

export const perceivedAccuracy = measureNamed('Perceived accuracy');
export const measuredAccuracy = measureNamed('Accuracy');

/**
 * Everyone sorted by what they said, then by what they scored: people who
 * didn't say the interactive version helped their accuracy, people who said so
 * but scored the same or lower with it, and people who said so and scored higher.
 */
export type Verdict = 'unsaid' | 'notHigher' | 'higher';
export const verdicts: readonly Verdict[] = perceivedAccuracy.better.map((said, k) =>
  said !== 1 ? 'unsaid' : measuredAccuracy.better[k] === 1 ? 'higher' : 'notHigher',
);

const saidAndScored = (scored: Better) =>
  perceivedAccuracy.better.filter((s, k) => s === 1 && measuredAccuracy.better[k] === scored).length;

/** Of the people who said it helped: how many scored higher, the same and lower with it. */
export const saidItHelped = {
  total: tally(perceivedAccuracy).interactive,
  higher: saidAndScored(1),
  same: saidAndScored(0),
  lower: saidAndScored(-1),
  /** Everyone else. */
  unsaid: verdicts.filter((v) => v === 'unsaid').length,
} as const;
