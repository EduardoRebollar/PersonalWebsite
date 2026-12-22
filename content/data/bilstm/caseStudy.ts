/* =============================================================================
   BiLSTM vs FFNN: data and copy for /work/bilstm-vs-ffnn (the "sewn" page).

   Source: the project repo's trained models and the paper's results table.
   Both models were rerun on the 7,979 held-back comments. Every count matched.
   Rates are worked out from the counts, so nothing is typed twice.
   ========================================================================== */

export type Counts = {
  /** Flagged, and people agreed. */
  caught: number;
  /** Flagged, but people had not marked it as this type. */
  falseAlarms: number;
  /** Marked by people, but not flagged. */
  missed: number;
};

export type ToxicType = {
  key: 'toxic' | 'obscene' | 'insult' | 'severe_toxic' | 'identity_hate' | 'threat';
  /** Name on the page. "Very toxic" is `severe_toxic` in the dataset. */
  label: string;
  /** Lowercase plural, for the sentence under the scarves. */
  inSentence: string;
  rarity: string;
  /** How many of the 7,979 comments really are this type. */
  real: number;
  ffnn: Counts;
  bilstm: Counts;
};

export const TEST_COMMENTS = 7979;

/** Three common types first, then three rare ones. Keep this order. */
export const types: readonly ToxicType[] = [
  {
    key: 'toxic', label: 'Toxic', inSentence: 'toxic comments', rarity: '1 in 11', real: 748,
    ffnn: { caught: 672, falseAlarms: 1026, missed: 76 },
    bilstm: { caught: 638, falseAlarms: 662, missed: 110 },
  },
  {
    key: 'obscene', label: 'Obscene', inSentence: 'obscene comments', rarity: '1 in 19', real: 421,
    ffnn: { caught: 387, falseAlarms: 553, missed: 34 },
    bilstm: { caught: 388, falseAlarms: 504, missed: 33 },
  },
  {
    key: 'insult', label: 'Insult', inSentence: 'insults', rarity: '1 in 19', real: 410,
    ffnn: { caught: 374, falseAlarms: 662, missed: 36 },
    bilstm: { caught: 367, falseAlarms: 546, missed: 43 },
  },
  {
    key: 'severe_toxic', label: 'Very toxic', inSentence: 'very toxic comments', rarity: '1 in 100', real: 80,
    ffnn: { caught: 75, falseAlarms: 422, missed: 5 },
    bilstm: { caught: 77, falseAlarms: 480, missed: 3 },
  },
  {
    key: 'identity_hate', label: 'Identity hate', inSentence: 'identity hate', rarity: '1 in 112', real: 71,
    ffnn: { caught: 58, falseAlarms: 549, missed: 13 },
    bilstm: { caught: 57, falseAlarms: 628, missed: 14 },
  },
  {
    key: 'threat', label: 'Threat', inSentence: 'threats', rarity: '1 in 614', real: 13,
    ffnn: { caught: 11, falseAlarms: 503, missed: 2 },
    bilstm: { caught: 10, falseAlarms: 513, missed: 3 },
  },
];

export const precision = (c: Counts): number => c.caught / (c.caught + c.falseAlarms);
export const recall = (c: Counts): number => c.caught / (c.caught + c.missed);
export const f1 = (c: Counts): number => (2 * c.caught) / (2 * c.caught + c.falseAlarms + c.missed);

const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;

/** Plain average over the six types (0.3514 vs 0.3665 for F1). */
export const average = (side: 'ffnn' | 'bilstm', score: (c: Counts) => number): number =>
  mean(types.map((t) => score(t[side])));

/* ---- Bars: one chart, three measures --------------------------------------- */

export type MetricKey = 'falseAlarms' | 'missed' | 'precision';

export type Metric = {
  key: MetricKey;
  /** Button text. */
  label: string;
  /** Section heading while this measure is on. */
  title: string;
  note: string;
  /** Value that fills the lane. Fixed, so bars can be compared between types. */
  max: number;
  lowerIsBetter: boolean;
  value: (c: Counts) => number;
  format: (v: number) => string;
  color: { ffnn: string; bilstm: string };
};

const whole = (v: number): string => Math.round(v).toLocaleString('en-US');

export const metrics: readonly Metric[] = [
  {
    key: 'falseAlarms', label: 'False alarms', title: 'How many false alarms each one raised',
    note: 'A false alarm is when a model sees a type of toxic that people didn’t. The BiLSTM raised 529 fewer on the three common types, but 147 more on the three rare ones.',
    max: 1026, lowerIsBetter: true, value: (c) => c.falseAlarms, format: whole,
    color: { ffnn: '#ffffff', bilstm: '#ffffff' },
  },
  {
    key: 'missed', label: 'Missed', title: 'How many each one missed',
    note: 'Being careful has a cost. Across all six types, the BiLSTM missed 206 and the FFNN missed 166. Most of that gap is on “toxic”.',
    max: 110, lowerIsBetter: true, value: (c) => c.missed, format: whole,
    color: { ffnn: '#f472b6', bilstm: '#f472b6' },
  },
  {
    key: 'precision', label: 'Flags that were right', title: 'How often a flag was right',
    note: 'Neither one is right even half the time. Toxic comments are rare, so I had both models flag anything even a little suspicious. That catches most of them, along with plenty of mistakes.',
    max: 0.52, lowerIsBetter: false, value: precision, format: (v) => `${(v * 100).toFixed(1)}%`,
    color: { ffnn: '#818cf8', bilstm: '#fb923c' },
  },
];

/* ---- Scarves: the sentence under them -------------------------------------- */

const compare = (d: number): string => `${Math.abs(d)}${d > 0 ? ' fewer' : ' more'}`;

export function scarfSentence(t: ToxicType): string {
  const alarms = t.ffnn.falseAlarms - t.bilstm.falseAlarms;
  const misses = t.ffnn.missed - t.bilstm.missed;
  const joiner = alarms > 0 === misses > 0 ? 'and' : 'but';
  return `On ${t.inSentence}, the BiLSTM raised ${compare(alarms)} false alarms ${joiner} missed ${compare(misses)}.`;
}

/* ---- Tug of war ------------------------------------------------------------- */

export type TugRow = { label: string; ffnn: number; bilstm: number };

/** Biggest BiLSTM win first, then the average on its own at the end. */
export const tug: readonly TugRow[] = [
  ...types
    .map((t) => ({ label: t.label, ffnn: f1(t.ffnn), bilstm: f1(t.bilstm) }))
    .sort((a, b) => b.bilstm - b.ffnn - (a.bilstm - a.ffnn)),
  { label: 'Average of all six', ffnn: average('ffnn', f1), bilstm: average('bilstm', f1) },
];

/** Flag position in percent. 50 is level, and 0.08 of F1 is 42 points of travel. */
export const tugPosition = (r: TugRow): number => 50 + ((r.bilstm - r.ffnn) / 0.08) * 42;

/* ---- "What the models really see" ------------------------------------------ */

export const intro =
  'I taught two AI models to spot toxic comments. One looks at each word by itself. The other reads the words around it too, like a person would. Both learned from the same comments, so it’s a fair fight! First, every comment gets cleaned: no capitals, no punctuation, no emojis. The models only know common words, so selfies, hashtags and bookworms become blanks. Then out come the scissors, even when a comment starts friendly and only turns nasty at the very end.';

/** Checked against the real 20,000-word list. These are the only ones missing. */
export const unknownWords: readonly string[] = ['emojis', 'selfies', 'hashtags', 'bookworms', 'scissors'];

export const MAX_WORDS = 75;

export const steps = [
  { label: '1. As I wrote it', note: 'Eighty-two words, with capitals and punctuation.' },
  { label: '2. Clean it up', note: 'Capitals and punctuation go. Even “it’s” turns into “its”.' },
  { label: '3. Cover rare words', note: 'The models know 20,000 words. Anything else gets the same blank patch, so “selfies” and “scissors” are gone.' },
  { label: '4. Cut at 75', note: 'The last seven words get cut off, so neither model finds out how this one ends.' },
] as const;

export type Token = { text: string; state: 'kept' | 'unknown' | 'cut' };

/** The text as each step leaves it. Step 0 is the original. */
export function tokensAt(step: 0 | 1 | 2 | 3): Token[] {
  const raw = intro.split(' ');
  if (step === 0) return raw.map((text) => ({ text, state: 'kept' }));
  return raw
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter(Boolean)
    .map((text, i): Token => {
      if (step === 3 && i >= MAX_WORDS) return { text, state: 'cut' };
      if (step >= 2 && unknownWords.includes(text)) return { text, state: 'unknown' };
      return { text, state: 'kept' };
    });
}

/* ---- "How I built them, in technical terms" -------------------------------- */

export const build: readonly { part: string; ffnn: string; bilstm: string }[] = [
  { part: 'Reading', ffnn: 'One 64-unit ReLU layer applied to each token', bilstm: 'Two bidirectional LSTM layers, 128 units each way' },
  { part: 'Combining', ffnn: 'Mean pooling', bilstm: 'Attention-weighted sum' },
  { part: 'Deciding', ffnn: 'One 64-unit ReLU layer', bilstm: 'One 128-unit ReLU layer' },
  { part: 'Dropout', ffnn: '0.3', bilstm: '0.4' },
  { part: 'Weights beyond embeddings', ffnn: '11,014', bilstm: '664,711' },
];

export const buildShared =
  '20,000-word vocabulary, 75 tokens, 100-dimension embeddings trained from scratch, Adam at 0.001 with weight decay, batches of 64, 25 epochs, BCEWithLogitsLoss with class weights, 0.3 threshold';

/* ---- "Loose ends" ------------------------------------------------------------ */

/** `rope` is the hanging length in px, before its frayed end. */
export const looseEnds: readonly { rope: number; title: string; body: string }[] = [
  { rope: 150, title: 'Not enough rare examples', body: 'Only 13 of the test comments were threats, so a single mistake changes the result a lot. I used 39,892 of about 160,000 comments. Next, I would use them all.' },
  { rope: 86, title: 'Three changes at once', body: "The BiLSTM reads in order, gives some words more attention, and is much bigger. I can't tell which one helped. Next, I'd add a newer kind of model called DistilBERT." },
  { rope: 112, title: 'Starting from zero', body: "Both models began with no idea what any word means, so rare words got little practice. Next, I'd start with ready-made word knowledge like GloVe or fastText." },
  { rope: 182, title: 'One cutoff for everything', body: "A comment gets flagged at 30 out of 100, whether that type is common or very rare. Next, I'd set a separate cutoff for each type." },
];

export const links = {
  work: '/#work',
  paper: '/projects/bilstm-vs-ffnn/paper.pdf',
  repo: 'https://github.com/EduardoRebollar/BiLSTM-vs-Feedforward-Neural-Networks-for-Toxicity-Detection',
} as const;
