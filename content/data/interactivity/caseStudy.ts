/* =============================================================================
   Interactivity & Interpretability: copy, results and small helpers for
   /work/interactivity-and-interpretability (the "blueprint" page).

   Sections are in page order. Counts of people come from measures.ts and
   chart values from studyCharts.ts, africaMap.ts and dtp3Coverage.ts; the
   study's estimates and control counts are here. A `lead` is the bold start
   of a sentence.
   ========================================================================== */

import { PARTICIPANTS, saidItHelped, type Measure, type Tally } from './measures';
import { colorBands, type AnswerChoice } from './studyCharts';

const FILES = '/projects/interactivity-and-interpretability';

export const links = {
  work: '/#work',
  repo: 'https://github.com/EduardoRebollar/Interactivity-and-Interpretability-in-Data-Visualization-Dashboards',
  paper: `${FILES}/paper.pdf`,
  poster: `${FILES}/poster.pdf`,
  proposal: `${FILES}/senior-comps-proposal.pdf`,
  miniProject: `${FILES}/mini-project-report.pdf`,
  ethics: `${FILES}/ethics-considerations.pdf`,
  chartData: 'https://ourworldindata.org/grapher/global-vaccination-coverage',
} as const;

/** The page around the building. */
export const page = {
  back: 'All work',
  backAtEnd: 'Back to all work',
  pause: 'Pause background',
  play: 'Play background',
  mapLabel: 'Sections on this page',
  /** What a wall between two versions says to screen readers, unless it has a value of its own. */
  wallValue: 'The wall between static and interactive',
} as const;

/* ---- 1. Entrance ------------------------------------------------------------- */

export const entrance = {
  title: 'Interactivity & Interpretability in Data Visualization Dashboards',
  /** The same title as drawn, one line each. */
  titleLines: ['Interactivity & Interpretability', 'in Data Visualization Dashboards'],
  static: { lead: 'Static version', text: 'An image of the chart. Nothing responds.' },
  interactive: { lead: 'Interactive version', text: 'The same chart, with tooltips and controls.' },
  wallLabel: 'Drag to compare the static and interactive versions',
  about:
    'My Senior Project tested whether interactive charts help people read data more accurately, or only make it feel easier. In a within-subjects design, 24 participants answered questions with a static and an interactive version of the same charts.',
  key: {
    usable: 'If it’s yellow, you can use it.',
    static: 'Hatched: static version',
    interactive: 'Solid: interactive version',
  },
  result:
    'The study detected no difference in accuracy, reasoning depth or mental effort. 22 of 24 participants preferred the interactive version, and answering with it took about 17% longer.',
  links: { paper: 'Read the paper', repo: 'Code and data', poster: 'Poster' },
} as const;

/* ---- 2. Study design --------------------------------------------------------- */

export const studyDesign = {
  /** No-break spaces keep “in counterbalanced order” on one line, as designed. */
  heading: 'Each participant used both versions, in\u00a0counterbalanced\u00a0order',
  text: 'It was a within-subjects design: all 24 participants used both versions in one session of about 40 minutes, so each person served as their own control. Half started with the static version and half with the interactive one, with two parallel question forms, so nobody saw the same question twice.',
  drawingLabel:
    'Twelve participants use the static version and twelve the interactive version. After six questions they swap.',
  swap: 'Swap versions',
  swapBack: 'Swap back',
  first: { lead: 'First version.', text: 'Six questions, then the survey and a break.' },
  second: {
    lead: 'Second version.',
    text: 'Six questions from the other form, then the survey again. In total, 288 answers: 144 per version.',
  },
} as const;

/* ---- 3. Line chart ------------------------------------------------------------ */

/** The two countries question 6 asks about. */
export const askedAbout = ['Central African Rep.', 'Ethiopia'] as const;
export const rightAnswer: AnswerChoice = '2004–2008';

export const lineChart = {
  heading: 'The interactive version adds tooltips and controls',
  text: 'This is question 6: DTP3 vaccination coverage in eight countries, 1985 to 2024. Both versions draw the same figure. The static version is an image. The interactive version responds to hovering and to the controls below it. Drag the divider to compare them.',
  static: 'Static version',
  interactive: 'Interactive version',
  wallLabel: 'Drag to compare the static and interactive line chart',
  /** For screen readers, after the chart. */
  summary:
    'DTP3 vaccine coverage in eight countries, 1985 to 2024. The Central African Republic drops below Ethiopia between 2006 and 2007.',
  filtering: {
    heading: 'Filtering',
    text: 'Hides or shows a country. On question 6, 23 of 24 participants filtered to exactly the two countries they were asked about.',
    label: 'Filter countries in the interactive version',
    toTwo: 'Filter to two',
    all: 'Show all',
  },
  zooming: {
    heading: 'Zooming',
    text: 'Narrows the years shown. 17 of 24 used the years slider on question 6.',
    label: 'First year shown',
    years: (from: number): string => `${from} to 2024`,
  },
  focusing: {
    heading: 'Focusing',
    text: {
      mouse: 'Fades every line but one. Click a line, or use this button. 2 of 24 used it on question 6.',
      touch: 'Fades every line but one. Tap a line, or use this button. 2 of 24 used it on question 6.',
    },
    button: 'Focus a line',
  },
  tooltips: {
    heading: 'Tooltips',
    text: {
      mouse: 'Show exact values for one year. Move the pointer over the interactive side. Hovering wasn’t logged.',
      touch:
        'Show exact values for one year. Tap the interactive side, or slide a finger across it. Hovering wasn’t logged.',
    },
  },
  sorting: {
    heading: 'Sorting and highlighting',
    text: 'Reorder bars and rows, or pick out a band in the color key.',
    /** A link to the control use section. A full stop follows it. */
    link: 'Try them in the other four charts',
  },
  question:
    'The Central African Republic’s coverage became lower than Ethiopia’s at some point after 2000. Roughly when did that first happen?',
  /** Under the answers, before one is picked. */
  unanswered: 'Every question could be answered from either version.',
  right: { lead: 'Right.', text: 'It dropped below between 2006 and 2007.' },
  wrong: {
    lead: 'Not that one.',
    /** With only the two countries in the question showing. */
    filtered: 'Follow the two lines from 2000. Drag the divider left to see more of them.',
    unfiltered: 'Try filtering to the two countries in the question.',
  },
} as const;

/* ---- 4. Measures --------------------------------------------------------------- */

/** "20 interactive, 3 no difference, 1 static" */
const sides = (t: Tally): string =>
  `${t.interactive} interactive, ${t.same} no difference, ${t.static} static`;

export const measuresSection = {
  heading: 'Survey responses favored interactive, outcome measures were mixed',
  text: 'Seventeen measures from the same 24 participants, one per floor: eleven survey responses and six outcome measures. Participants stand on the side of the version that came out better for them. Compare perceived accuracy, near the middle, with measured accuracy, near the bottom.',
  /** Under a measure's name: "Better with interactive: 20. Better with static: 1. No difference: 3." */
  counts: (t: Tally): string =>
    [
      `Better with interactive: ${t.interactive}.`,
      `Better with static: ${t.static}.`,
      t.same ? `No difference: ${t.same}.` : '',
      t.counted < PARTICIPANTS ? 'One participant had no usable timing.' : '',
    ]
      .filter(Boolean)
      .join(' '),
  floorLabel: (measure: Measure, t: Tally): string => `${measure.name}. ${sides(t)}.`,
  dividerLabel: 'Drag the divider for this measure',
  dividerValue: sides,
  liftLabel: 'Choose a measure. Up and down arrows move between them.',
  groups: { survey: 'Survey responses', outcome: 'Outcome measures' },
  columns: { static: 'Static', same: 'No diff.', interactive: 'Interactive' },
  note: 'Each row is one measure, with one window per participant. White means better with interactive, hatched means better with static, and an empty frame means no difference. These are counts of participants, not effect sizes. The estimates and confidence intervals are below.',
} as const;

/* ---- 5. Results ------------------------------------------------------------------ */

export type HypothesisTest = {
  name: string;
  unit: string;
  /** Interactive minus static, with its 95% confidence interval. */
  estimate: number;
  low: number;
  high: number;
  /** The largest difference the door can swing to. */
  limit: number;
  /** The same numbers as the paper prints them. */
  estimateText: string;
  interval: string;
  p: string;
};

export const tests: readonly HypothesisTest[] = [
  {
    name: 'Accuracy',
    unit: 'RQ1, questions correct of 6',
    estimate: 0.33,
    low: -0.21,
    high: 0.88,
    limit: 1.5,
    estimateText: '+0.33',
    interval: '−0.21 to +0.88',
    p: '0.433',
  },
  {
    name: 'Reasoning depth',
    unit: 'RQ2, 0 to 2 per justification',
    estimate: 0.05,
    low: -0.13,
    high: 0.23,
    limit: 0.5,
    estimateText: '+0.05',
    interval: '−0.13 to +0.23',
    p: '0.560',
  },
  {
    name: 'Mental effort',
    unit: 'RQ3, Paas scale, 1 to 9',
    estimate: -0.63,
    low: -1.35,
    high: 0.1,
    limit: 2,
    estimateText: '−0.63',
    interval: '−1.35 to +0.10',
    p: '0.264',
  },
];

/** Correct answers out of 24 for each question, both forms together. */
export const questions: readonly { name: string; static: number; interactive: number }[] = [
  { name: 'Describe two trends', static: 5, interactive: 6 },
  { name: 'Rank the bars', static: 22, interactive: 23 },
  { name: 'Who improved most', static: 14, interactive: 15 },
  { name: 'Lowest or highest cell', static: 21, interactive: 23 },
  { name: 'Count on a map', static: 24, interactive: 24 },
  { name: 'When two lines crossed', static: 18, interactive: 21 },
];

/** Correct answers out of 144 for all six questions. */
export const allQuestions = {
  static: questions.reduce((sum, q) => sum + q.static, 0),
  interactive: questions.reduce((sum, q) => sum + q.interactive, 0),
} as const;

export const results = {
  heading: 'No difference detected in accuracy, reasoning depth or mental effort',
  text: 'Each door rests at the estimated difference, interactive minus static, and its pale swing is the 95% confidence interval. A closed door is zero. All three intervals include zero, and none was significant after Holm’s correction. Drag a door to compare other values with the interval.',
  door: {
    label: (t: HypothesisTest): string =>
      `${t.name}. Drag to compare other values with the confidence interval.`,
    value: (t: HypothesisTest): string => `${t.estimateText}, 95% confidence interval ${t.interval}`,
    staticHigher: 'static higher',
    interactiveHigher: 'interactive higher',
    /** Where the line has to wrap, it wraps between the two results. */
    interval: (t: HypothesisTest): string => `95% CI, ${t.interval}. Holm\u00a0p\u00a0=\u00a0${t.p}`,
    inside: 'Inside the 95% CI',
    outside: 'Outside the 95% CI',
    /** For screen readers, while the door is somewhere else than its estimate. */
    movedTo: (reading: string, place: string): string => `${reading}. ${place}`,
  },
  byQuestion: {
    heading: 'Correct answers by question',
    text: 'Out of 24 per version. Q1 showed a floor effect (almost everyone missed it) and Q5 a ceiling effect (everyone got it right), so neither left much room for a difference.',
    all: { lead: 'All six', text: 'out of 144', label: 'All six questions' },
    /** "Q1", in front of a question's name. */
    lead: (n: number): string => `Q${n}`,
    label: (n: number, name: string): string => `Question ${n}. ${name}`,
    value: (q: { static: number; interactive: number }): string =>
      `${q.static} correct with static, ${q.interactive} with interactive`,
  },
  time: {
    heading: 'Time per question was about 17% longer with interactive',
    text: 'For every 60 seconds on a static question, participants spent about 70 on an interactive one. Time was a secondary outcome: it’s an estimate, not a hypothesis test.',
    drawingLabel:
      'Time per question: 60 seconds with static, about 70 with interactive, with a 95% confidence interval of 63 to 78.',
    interval: '95% CI, 63 to 78 seconds (×1.05 to ×1.30)',
    /** The clock beside each hallway. The interactive one ends on "about 70 seconds". */
    clock: (seconds: number, about = false): string =>
      `${about ? 'about ' : ''}${Math.round(seconds)} seconds`,
    compare: 'Compare the times',
    again: 'Start again',
    note: 'Both walk at the same speed. One second here is ten seconds in the study.',
  },
} as const;

/** Seconds per question: 60 with static, and what the ×1.17 ratio (×1.05 to ×1.30) makes of them. */
export const timePerQuestion = { static: 60, interactive: 70, low: 63, high: 78 } as const;

/* ---- 6. Control use ---------------------------------------------------------------- */

/** How many of the 24 participants used each control at least once. */
const usedBy = {
  countries: 23,
  years: 21,
  barSort: 15,
  rowSort: 12,
  mapKey: 11,
  heatmapKey: 5,
  scatterKey: 4,
} as const;

export type Control = {
  name: string;
  chart: string;
  usedBy: number;
  /** Built into a color key, with nothing marking it as a control. */
  inKey: boolean;
};

export const controls: readonly Control[] = [
  { name: 'Country buttons', chart: 'Line chart', usedBy: usedBy.countries, inKey: false },
  { name: 'Years narrowed to 2000+', chart: 'Line chart', usedBy: usedBy.years, inKey: false },
  { name: 'Bar sort', chart: 'Bar chart', usedBy: usedBy.barSort, inKey: false },
  { name: 'Row sort', chart: 'Heatmap', usedBy: usedBy.rowSort, inKey: false },
  { name: 'Map key', chart: 'Map', usedBy: usedBy.mapKey, inKey: true },
  { name: 'Heatmap key', chart: 'Heatmap', usedBy: usedBy.heatmapKey, inKey: true },
  { name: 'Scatter-plot key', chart: 'Scatter plot', usedBy: usedBy.scatterKey, inKey: true },
];

const usedByText = (n: number): string => `Used by ${n} of 24 participants`;

export const controlUse = {
  heading: 'Three controls most participants missed',
  text: 'These are the study’s other four charts, redrawn. The sort controls have visible buttons. Three more controls are built into the charts, and as in the study, nothing marks them as clickable. Try to find them.',
  /** The score: "1 of 3" and what it means. */
  score: {
    count: (n: number): string => `${n} of 3`,
    none: 'unmarked controls found so far.',
    some: 'unmarked controls found. Keep looking.',
    all: 'unmarked controls found. Only 3 of the 24 participants used all three.',
    shown: 'controls shown. They were the color keys.',
    show: 'Show me where',
  },
  bars: {
    question: 'Which country had the third-highest coverage?',
    about: 'Q2, bar chart. MCV1 coverage, 2017',
    label: 'Measles vaccine coverage in ten countries, 2017. China 99, Vietnam 97, India 90.',
    sort: 'Sort high to low',
    unsort: 'Sort A to Z',
    used: `${usedByText(usedBy.barSort)}.`,
  },
  heatmap: {
    question: 'Which country has the single lowest coverage?',
    about: 'Q4, heatmap. MCV1 coverage, 2000 to 2024',
    label: 'Measles vaccine coverage in twelve countries, 2000 to 2024. The lowest is Chad in 2005.',
    sort: 'Sort rows, lowest first',
    unsort: 'Sort rows A to Z',
    used: `${usedByText(usedBy.rowSort)}.`,
    key: { chart: 'the heatmap', usedBy: usedBy.heatmapKey },
  },
  scatter: {
    question: 'Which country improved the most?',
    about: 'Q3, scatter plot. DTP3 coverage, 2000 and 2024',
    label:
      'Vaccine coverage in 21 African countries, 2000 across and 2024 up. Niger improved the most, from 34 to 86.',
    across: 'Coverage in 2000, %',
    up: 'Coverage in 2024, %',
    key: { chart: 'the scatter plot', usedBy: usedBy.scatterKey },
  },
  map: {
    question: 'How many of these countries were below 50%?',
    about: 'Q5, map. DTP3 coverage, 2013',
    label:
      'Vaccine coverage in 18 African countries, 2013. Chad, Nigeria and the Central African Republic are below 50%.',
    key: { chart: 'the map', usedBy: usedBy.mapKey },
  },
  /** Under a color key: its unit until it's found, then what it was. */
  key: {
    label: (chart: string): string => `Color key for ${chart}`,
    unit: 'Coverage, %',
    found: 'You found one.',
    shown: 'The key was a control.',
    used: (n: number): string => `Used by ${n} of 24.`,
    /** The picked countries by name, or how many there are past four. */
    picked: (hits: readonly { country: string; coverage: number }[]): string =>
      hits.length > 4
        ? `${hits.length} countries highlighted`
        : hits.map((h) => `${h.country} ${h.coverage}%`).join(', '),
  },
  schedule: {
    heading: 'Participants who used each control',
    text: 'One window per participant, filled if they used the control at least once. The dashed rows are controls in a color key, and 13 participants used none of those.',
    rowLabel: (n: number): string => `${n} of 24 participants`,
    note: 'Hovering wasn’t logged. In the survey, 23 of 24 participants said they hovered at least once.',
  },
} as const;

/** A color band in words: "below 40%", "40 to 49%", "90% and up". */
export function bandName(index: number): string {
  const next = colorBands[index + 1];
  if (index === 0) return `below ${next?.from}%`;
  const from = colorBands[index]?.from;
  return next ? `${from} to ${next.from - 1}%` : `${from}% and up`;
}

/* ---- 7. Conclusions ------------------------------------------------------------------ */

export const verdict = {
  heading: 'Perceived accuracy didn’t match measured accuracy',
  sortLabel: 'Sort the 24 participants by',
  said: 'What they said',
  scored: 'What they scored',
  drawingLabel: `${saidItHelped.total} of 24 participants said the interactive version helped them answer more accurately. Of those, ${saidItHelped.higher} scored higher with it, ${saidItHelped.same} scored the same and ${saidItHelped.lower} scored lower.`,
  captions: {
    unsaid: 'didn’t say it helped',
    saidItHelped: 'said the interactive version helped them answer more accurately',
    notHigher: 'said it helped, scored the same or lower',
    higher: 'said it helped, scored higher',
  },
  filledSaid: 'Filled in: said the interactive version helped.',
  filledScored: 'Filled in: scored higher with the interactive version.',
} as const;

export const affordance = {
  heading: 'Controls need a visible affordance',
  text: 'Both keys work the same way. Only one looks clickable.',
  /** Not on a phone, where the two stand one over the other. */
  drag: 'Drag the divider to compare them.',
  wallLabel: 'Drag to compare the color key in the study with a marked version',
  study: {
    lead: 'In the study',
    text: usedByText(usedBy.scatterKey),
    label: 'Color key',
    note: 'Coverage in 2024, %',
  },
  marked: {
    lead: 'With an affordance',
    text: 'A redesign, not tested',
    label: 'Color key, marked as clickable',
    note: { mouse: 'Click a band to highlight its countries', touch: 'Tap a band to highlight its countries' },
  },
  unpicked: 'One dot per country in the scatter plot.',
  /** "40 to 49%: Central African Rep.", or "No countries at 50 to 59%." */
  picked: (band: number, countries: readonly string[]): string => {
    const name = bandName(band);
    return countries.length
      ? `${name.charAt(0).toUpperCase()}${name.slice(1)}: ${countries.join(', ')}`
      : `No countries at ${name}.`;
  },
} as const;

export const limitations = {
  heading: 'Limitations',
  text: '“No difference detected” doesn’t mean there is no effect.',
  items: [
    { id: 'platform', title: 'One platform', text: 'Plotly Dash' },
    { id: 'grader', title: 'One grader', text: 'Me, blind to version' },
    { id: 'sample', title: 'Convenience sample', text: 'Volunteers, mostly undergraduates' },
    { id: 'builder', title: 'They knew I built it', text: 'Could bias the survey ratings' },
  ],
} as const;

export const miniProject = {
  heading: 'Earlier mini-project',
  text: 'Six participants, between-subjects.',
  drawingLabel: 'Two participants used the static version and four used the interactive version.',
  findings: [
    { lead: 'Less', text: 'overwhelming' },
    { lead: 'No more', text: 'accurate' },
    { lead: 'Slower', text: 'to finish' },
  ],
} as const;

export const documents = [
  { id: 'paper', title: 'Paper', href: links.paper, kind: 'PDF' },
  { id: 'poster', title: 'Poster', href: links.poster, kind: 'PDF' },
  { id: 'repo', title: 'Code and data', href: links.repo, kind: 'GitHub' },
  { id: 'proposal', title: 'Proposal', href: links.proposal, kind: 'PDF' },
  { id: 'miniProject', title: 'Mini-project report', href: links.miniProject, kind: 'PDF' },
  { id: 'ethics', title: 'Ethics considerations', href: links.ethics, kind: 'PDF' },
] as const;

/** Where the data comes from: `before`, a link reading `source`, then `after`. */
export const credit = {
  before:
    'Chart data: WHO/UNICEF estimates of national immunization coverage (WUENIC, 2025 release), via ',
  source: 'Our World in Data',
  after: '. Map shapes: Natural Earth.',
} as const;

/** The title block in the corner of the sheet. */
export const titlePlate = [
  { term: 'Author', value: 'Eduardo Rebollar' },
  { term: 'Advisor', value: 'Hector Camarillo' },
  { term: 'Project', value: 'Senior Project, Computer Science' },
  { term: 'College', value: 'Occidental College' },
  { term: 'Date', value: 'Fall 2026' },
] as const;

/* ---- Rooms ---------------------------------------------------------------------------- */

/** The page's sections in order: a short name for the side map, and the heading it opens with. */
export const rooms = [
  { id: 'entrance', name: 'Intro', heading: entrance.title },
  { id: 'both', name: 'Study design', heading: studyDesign.heading },
  { id: 'chart', name: 'Line chart', heading: lineChart.heading },
  { id: 'floors', name: 'Measures', heading: measuresSection.heading },
  { id: 'results', name: 'Results', heading: results.heading },
  { id: 'switches', name: 'Control use', heading: controlUse.heading },
  { id: 'exit', name: 'Conclusions', heading: verdict.heading },
] as const;
export type RoomId = (typeof rooms)[number]['id'];
/** What the side map links to: the id of a section on the page. */
export const roomAnchor = (id: RoomId): string => `bp-room-${id}`;
