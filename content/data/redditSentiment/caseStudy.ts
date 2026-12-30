/* =============================================================================
   Reddit Sentiment & Market Response: copy and small helpers for
   /work/reddit-sentiment (the "jukebox" page).

   Every number that appears in a sentence is worked out from records.ts, so
   swapping in exact data later updates the page by itself. Plain language is
   deliberate: "one week later", not "quarterly horizon".
   ========================================================================== */

import {
  chance,
  longPlayers,
  singles,
  type LongPlayer,
  type Single,
  type Ticker,
} from './records';

/** Singles are one stock for one week. LPs are one company for three months. */
export type View = 'week' | 'quarter';
/** What the knob compares with: 0 just the price, 1 the market, 2 similar stocks. */
export type Mix = 0 | 1 | 2;
export type Play = Single | LongPlayer;

export const links = {
  work: '/#work',
  report: '/projects/reddit-sentiment/report.pdf',
  repo: 'https://github.com/EshanPrakash/reddit-stock-sentiment',
} as const;

/* ---- Names ---------------------------------------------------------------- */

export const companyName: Record<Ticker, string> = {
  NVDA: 'Nvidia', TSLA: 'Tesla', AAPL: 'Apple', GOOGL: 'Google', MSFT: 'Microsoft',
  AMZN: 'Amazon', META: 'Meta', AMD: 'AMD', INTC: 'Intel', JPM: 'JPMorgan',
  BAC: 'Bank of America', NFLX: 'Netflix', GS: 'Goldman Sachs', MS: 'Morgan Stanley',
  C: 'Citigroup', ADBE: 'Adobe', WFC: 'Wells Fargo', SCHW: 'Schwab', CRM: 'Salesforce',
  ORCL: 'Oracle', LLY: 'Eli Lilly', CVS: 'CVS', PFE: 'Pfizer',
};

const HEALTH: readonly Ticker[] = ['LLY', 'PFE', 'CVS'];
const FINANCE: readonly Ticker[] = ['JPM', 'BAC', 'GS', 'MS', 'C', 'WFC', 'SCHW'];

/** The group each stock is compared with (XLV, XLF or XLK in the report). */
export function peersOf(ticker: Ticker): string {
  if (HEALTH.includes(ticker)) return 'Health stocks';
  if (FINANCE.includes(ticker)) return 'Finance stocks';
  return 'Tech stocks';
}

/** The five stocks with singles, in jukebox order. Their row letters are A to E. */
export const weeklyTickers = ['NVDA', 'TSLA', 'AAPL', 'GOOGL', 'MSFT'] as const;

/** Weeks run Tuesday to Monday in the project's code. 0 → "April 10", 11 → "June 26". */
export function weekLabel(week: number): string {
  // Every record asks for its label as the page starts, and a phone is slow to set up a date formatter.
  const monday = new Date(Date.UTC(2023, 3, 10 + 7 * week));
  return `${['April', 'May', 'June'][monday.getUTCMonth() - 3]} ${monday.getUTCDate()}`;
}

/** "B9" for Tesla's ninth week. */
export function singleCode(ticker: Single['ticker'], week: number): string {
  return `${'ABCDE'.charAt(weeklyTickers.indexOf(ticker))}${week + 1}`;
}

export const isSingle = (play: Play): play is Single => 'week' in play;

/* ---- Reading a record ------------------------------------------------------ */

export const records = (view: View): readonly Play[] => (view === 'week' ? singles : longPlayers);

/** A hit did better than similar stocks. */
export const isHit = (play: Play): boolean => play.vsPeers > 0;

/** The gloomier half of the rack: 29 of the 58 singles, 11 of the 23 LPs. */
export const GLOOMY_COUNT: Record<View, number> = { week: 29, quarter: 11 };
export const isGloomy = (view: View, index: number): boolean => index < GLOOMY_COUNT[view];

/** Rack groups, as [from, to) positions in the sorted list. */
export const rackGroups: Record<View, readonly { from: number; to: number; name: string }[]> = {
  week: [
    { from: 0, to: 19, name: 'Gloomiest 19' },
    { from: 19, to: 39, name: 'Middle 20' },
    { from: 39, to: 58, name: 'Happiest 19' },
  ],
  quarter: [
    { from: 0, to: 11, name: 'Gloomiest 11' },
    { from: 11, to: 23, name: 'Happiest 12' },
  ],
};

export const hitsBetween = (view: View, from: number, to: number): number =>
  records(view).slice(from, to).filter(isHit).length;

/* ---- Numbers as words ------------------------------------------------------ */

const MINUS = '\u2212';

/** Mood to two places with a real minus sign: "−0.14". */
export const moodText = (v: number): string =>
  `${v < -0.0005 ? MINUS : ''}${Math.abs(v).toFixed(2)}`;

/** Gauge number: "+0.94", "−0.86", "0.00". */
export const signedMood = (v: number): string =>
  `${v > 0.004 ? '+' : v < -0.004 ? MINUS : ''}${Math.abs(v).toFixed(2)}`;

/** "+3.0" */
export const signed = (v: number): string =>
  `${v > 0.049 ? '+' : v < -0.049 ? MINUS : ''}${Math.abs(v).toFixed(1)}`;

/** "rose 14.8%", "fell 0.7%", "barely moved" */
export function didWhat(v: number, places = 1): string {
  if (Math.abs(v) < 0.05) return 'barely moved';
  return `${v > 0 ? 'rose' : 'fell'} ${Math.abs(v).toFixed(places)}%`;
}

/** The verdict line: "Tesla rose 14.8% the week after. Tech stocks overall rose 2.2%." */
export function verdict(play: Play): string {
  const peers = play.move - play.vsPeers;
  // Two places when one place would make the two moves look the same.
  const places = play.move.toFixed(1) === peers.toFixed(1) ? 2 : 1;
  const when = isSingle(play) ? 'the week after' : 'over the next three months';
  const group = isSingle(play) ? 'Tech stocks' : peersOf(play.ticker);
  const close =
    Math.abs(play.vsPeers) < 0.05 ? ' That’s a hair short, so it counts as a flop.' : '';
  return `${companyName[play.ticker]} ${didWhat(play.move, places)} ${when}. ${group} overall ${didWhat(peers, places)}.${close}`;
}

/* ---- Marked words ------------------------------------------------------------ */

/**
 * How a marked word shows: in its mood's color (gloomy and flop blue, happy
 * pink, hit gold, the page's own code), or, for `count`, a number that rolls
 * up like a mechanical counter.
 */
export type MarkKind = 'gloomy' | 'happy' | 'hit' | 'flop' | 'count';
export type MarkedPart = { text: string; mark?: MarkKind };
/** Copy with some words marked. `text` is the plain sentence. */
export type Marked = { text: string; parts: readonly MarkedPart[] };

const isWordChar = (c: string | undefined): boolean => !!c && /[\p{L}\p{N}]/u.test(c);

/** Where `word` appears as a whole word in `text`, from `from` on; −1 if it doesn't. */
function findWord(text: string, word: string, from: number): number {
  for (let at = text.indexOf(word, from); at >= 0; at = text.indexOf(word, at + 1)) {
    if (!isWordChar(text[at - 1]) && !isWordChar(text[at + word.length])) return at;
  }
  return -1;
}

/**
 * Copy with words to mark: `marked('The gloomier Reddit…', ['gloomier', 'gloomy'])`.
 * Each mark is the next whole-word match after the one before it, so list them
 * in reading order. A mark that isn't found throws when this file loads (so
 * the build fails), rather than a reworded sentence quietly losing it.
 */
export function marked(text: string, ...marks: readonly (readonly [word: string, kind: MarkKind])[]): Marked {
  const parts: MarkedPart[] = [];
  let from = 0;
  for (const [word, kind] of marks) {
    if (kind === 'count' && !/^\d+$/.test(word)) throw new Error(`marked(): a count must be digits, got “${word}”`);
    const at = findWord(text, word, from);
    if (at < 0) throw new Error(`marked(): “${word}” not found after position ${from} in “${text}”`);
    if (at > from) parts.push({ text: text.slice(from, at) });
    parts.push({ text: word, mark: kind });
    from = at + word.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return { text, parts };
}

/* ---- 1. Title and jukebox -------------------------------------------------- */

export const hero = {
  title: 'Reddit Sentiment & Market Response',
  question: 'Does Reddit’s mood tell you where a stock goes next?',
  /** `skip` is a button that scrolls to the answer. */
  lede: marked(
    'We scored the mood of about 900 Reddit posts from spring 2023, then checked how each stock did afterwards. Play the records to find out what happened, or ',
    ['900', 'count'],
  ),
  skip: 'skip to the answer',
  views: { week: 'Singles: one week later', quarter: 'LPs: three months later' },
} as const;

export const howTo: Record<View, readonly { title: string; text: string }[]> = {
  week: [
    { title: 'Pick a record', text: 'Each one is a stock for one week in spring 2023.' },
    { title: 'Check the face', text: 'It shows how Reddit felt, next to the other records.' },
    { title: 'Hit or flop?', text: 'Guess if it beat tech stocks overall the week after.' },
  ],
  quarter: [
    { title: 'Pick a record', text: 'Each one is a company, April to June 2023.' },
    { title: 'Check the face', text: 'It shows how Reddit felt, next to the other records.' },
    { title: 'Hit or flop?', text: 'Guess if it beat similar stocks three months later.' },
  ],
};

/** Small line above the headline: "B9: Tesla, week to June 5". */
export const recordTitle = (play: Play): string =>
  isSingle(play)
    ? `${singleCode(play.ticker, play.week)}: ${companyName[play.ticker]}, week to ${weekLabel(play.week)}`
    : `LP: ${companyName[play.ticker]}, April to June`;

export function askText(view: View, index: number): string {
  const play = records(view)[index];
  const group = play && !isSingle(play) ? peersOf(play.ticker).toLowerCase() : 'tech stocks';
  const after = view === 'week' ? 'the week after' : 'over the next three months';
  return `This mood is in the ${isGloomy(view, index) ? 'gloomier' : 'happier'} half of our ${records(view).length} records. Did the stock beat ${group} overall ${after}?`;
}

export const machine = {
  gloomy: 'A gloomy one',
  happy: 'A happy one',
  playing: 'Listening…',
  playingText: 'Checking what happened next.',
  hit: 'It’s a hit!',
  flop: 'It flopped',
  sayHit: 'It’s a hit',
  sayFlop: 'It’s a flop',
  next: 'Drop a coin for another',
  playAll: { week: 'Play all 58', quarter: 'Play all 23' },
  clear: 'Clear the rack',
  soundOn: 'Sound is on',
  soundOff: 'Turn sound on',
  prompt: 'Pick a record, then call it',
  dotsKey: 'More dots, happier Reddit',
  notPlayed: 'Not played yet',
  outOfOrder: 'Out of order',
  rackCaption: (view: View): string =>
    `All ${records(view).length} records, with the gloomiest Reddit on the left. Hits pop up in gold.`,
  /** Shown once every record has been played. */
  allPlayed: {
    week: {
      headline: 'Gloom wins',
      text: `${hitsBetween('week', 0, 19)} of the 19 gloomiest were hits. Only ${hitsBetween('week', 39, 58)} of the 19 happiest were. Pick any record to play it again.`,
    },
    quarter: {
      headline: 'Mixed bag',
      text: `${hitsBetween('quarter', 11, 23)} of the 12 happiest were hits, and ${hitsBetween('quarter', 0, 11)} of the 11 gloomiest. Pick any record to play it again.`,
    },
  },
  /** "You called 1 of 2" and "Picking the opposite of Reddit 1 of 2" */
  score: { you: 'You called', opposite: 'Picking the opposite of Reddit' },
  /** Printed on an LP's label, where a single shows its week. */
  lpDate: 'Apr to Jun',
  sticker: { hit: 'Hit!', flop: 'Flop' },
  /** Names for screen readers. */
  viewsLabel: 'Choose how long to wait',
  stocksLabel: 'Pick a stock',
  weeksLabel: 'Pick a week',
  companiesLabel: 'Pick a company',
  rackLabel: (view: View): string =>
    `A record player and a rack of ${records(view).length} records, sorted from gloomiest to happiest.`,
  sleeveLabel: (name: string, gloomy: boolean): string =>
    `Record sleeve for ${name}, with a ${gloomy ? 'gloomy' : 'happy'} face`,
} as const;

/** How many of a title strip's five dots are filled: more dots, happier Reddit. */
export const moodLevel = (mood: number): number =>
  Math.max(0, Math.min(5, Math.round(((mood + 0.2) / 1.1) * 5)));

/** Under a rack group: "Not played yet", "1 of 3 hit", then "14 hits" once all are played. */
export function groupScore(hits: number, played: number, size: number): string {
  if (!played) return machine.notPlayed;
  return played === size ? `${hits} hits` : `${hits} of ${played} hit`;
}

/** A strip's top line: "B9", or "B9: hit" once played. `hit` is undefined until then. */
export const stripCode = (code: string, hit?: boolean): string =>
  hit === undefined ? code : `${code}: ${hit ? 'hit' : 'flop'}`;

/** A strip's name for screen readers: "B9, week to June 5, mood 0.30, a hit". */
export function stripLabel(play: Play, hit?: boolean): string {
  const result = hit === undefined ? '' : hit ? ', a hit' : ', a flop';
  const name = isSingle(play)
    ? `${singleCode(play.ticker, play.week)}, week to ${weekLabel(play.week)}`
    : companyName[play.ticker];
  return `${name}, mood ${moodText(play.mood)}${result}`;
}

/** A missing single (Nvidia's A7 and A8). */
export const outOfOrderLabel = (code: string): string => `${code}, out of order`;

/* ---- 2. The answer --------------------------------------------------------- */

export const answer = {
  week: {
    heading: 'The gloomy ones were the hits',
    text: marked(
      'The gloomier Reddit was about a stock, the better it tended to do the week after. The happier Reddit was, the worse it tended to do.',
      ['gloomier', 'gloomy'],
      ['better', 'hit'],
      ['happier', 'happy'],
      ['worse', 'flop'],
    ),
    groups: [
      { label: 'When Reddit was gloomiest', from: 0, to: 19 },
      { label: 'When Reddit was happiest', from: 39, to: 58 },
    ],
    sure: marked(
      'It’s a weak pattern. But going by the exact numbers, chance alone would make one this strong only about 1 time in 100.',
      ['100', 'count'],
    ),
  },
  quarter: {
    heading: 'Wait three months and the tune gets lost',
    text: marked(
      'Three months later, there was no clear pattern. The happier companies did a bit better, but that could easily be chance.',
      ['happier', 'happy'],
      ['better', 'hit'],
    ),
    groups: [
      { label: 'The 11 gloomiest companies', from: 0, to: 11 },
      { label: 'The 12 happiest companies', from: 11, to: 23 },
    ],
    sure: marked('Going by the exact numbers, chance alone would make a tilt like this about 1 time in 7.'),
  },
  /** Under each group of discs: "**14 of 19** were hits". */
  wereHits: 'were hits',
} as const;

/* ---- 3. What made the playlist --------------------------------------------- */

export const method = {
  heading: 'What made the playlist',
  ask: 'How we did it, for our group final at Occidental College',
  steps: [
    {
      title: 'Listen in',
      text: marked(
        'We collected posts from r/WallStreetBets, r/stocks and r/StockMarket, April to June 2023. Keeping the ones with a typical number of upvotes or comments, or more, left about 900 posts on 23 of the 50 big companies we looked for.',
        ['900', 'count'],
        ['23', 'count'],
        ['50', 'count'],
      ),
    },
    {
      title: 'Name the mood',
      text: marked(
        'A tool called VADER scored each post, from −1 for very gloomy to +1 for very happy. We averaged the scores for each record. Most came out a little happy or more, so “gloomy” here means gloomier than the rest.',
        ['gloomy', 'gloomy'],
        ['happy', 'happy'],
      ),
    },
    {
      title: 'Press play',
      text: marked(
        'We checked what prices did next: one week later for five stocks, and three months later for all 23. A hit did better than similar stocks. A flop did worse.',
        ['hit', 'hit'],
        ['flop', 'flop'],
      ),
    },
  ],
  /** At the top of each card: "Step 1". */
  step: (n: number): string => `Step ${n}`,
} as const;

/* ---- 4. Sound check --------------------------------------------------------- */

export type PostPart = { text: string; tone?: 'happy' | 'gloomy' };

export const soundCheck = {
  heading: 'Sound check',
  ask: 'How do you measure a mood?',
  text: marked(
    'VADER looks for happy and gloomy words and adds them up. Press a post to try it. We made these four up, but the scores are VADER’s real answers.',
    ['happy', 'happy'],
    ['gloomy', 'gloomy'],
  ),
  gauge: 'What VADER hears',
  words: 'Words it noticed, scored from −4 to +4',
  noWords: 'It found no mood words to score',
  /** Printed on the gauge: its name, and the two lamps. */
  meter: { name: 'Mood', low: 'Gloomy', high: 'Happy' },
  /** Names for screen readers. */
  postsLabel: 'Pick a post',
} as const;

/** Made-up posts. `score` and `words` are VADER's real output for each one. */
export const posts: readonly {
  parts: readonly PostPart[];
  score: number;
  words: readonly { word: string; score: number }[];
  says: string;
}[] = [
  {
    parts: [
      { text: 'Bad', tone: 'gloomy' }, { text: ' week for bank stocks. I’m ' },
      { text: 'worried', tone: 'gloomy' }, { text: ' and I ' },
      { text: 'hate', tone: 'gloomy' }, { text: ' waiting.' },
    ],
    score: -0.86,
    words: [{ word: 'bad', score: -2.5 }, { word: 'worried', score: -1.2 }, { word: 'hate', score: -2.7 }],
    says: 'Three gloomy words drag it right down.',
  },
  {
    parts: [{ text: 'Tesla reports deliveries on Thursday.' }],
    score: 0,
    words: [],
    says: 'Just a fact. No feelings, so no mood.',
  },
  {
    parts: [
      { text: 'I ' }, { text: 'love', tone: 'happy' }, { text: ' this stock. ' },
      { text: 'Best', tone: 'happy' }, { text: ' earnings ever, I’m so ' },
      { text: 'happy', tone: 'happy' }, { text: ' I bought it!' },
    ],
    score: 0.94,
    words: [{ word: 'love', score: 3.2 }, { word: 'best', score: 3.2 }, { word: 'happy', score: 2.7 }],
    says: 'Three happy words push it right up.',
  },
  {
    parts: [
      { text: 'Great', tone: 'happy' }, { text: ', another red day. I just ' },
      { text: 'love', tone: 'happy' }, { text: ' ' },
      { text: 'losing', tone: 'gloomy' }, { text: ' money.' },
    ],
    score: 0.77,
    words: [{ word: 'great', score: 3.1 }, { word: 'love', score: 3.2 }, { word: 'losing', score: -1.6 }],
    says: 'Oops. It hears “great” and “love”, and misses the joke.',
  },
];

/* ---- 5. Turn down the background noise -------------------------------------- */

export const noise = {
  heading: 'Turn down the background noise',
  ask: 'Is the pattern real, or just chance?',
  text: marked(
    'Each dot is one record. Further right means a happier Reddit, and higher means the stock did better afterwards. Some weeks nearly every stock goes up, so turn the knob to take that out.',
    ['happier', 'happy'],
    ['better', 'hit'],
  ),
  views: { week: 'One week later', quarter: 'Three months later' },
  viewsLabel: 'Choose which records to chart',
  reads: {
    week: 'The line slopes down: the happier Reddit was, the worse the week after.',
    quarter: 'The line slopes up, but look at the luck meter.',
  },
  /** Which ending shows is worked out from the band (see `flatLineFits` in chartMath.ts). */
  band: 'The pink band is how far luck could tilt it. A flat line ',
  bandFits: 'still fits inside, so this could be luck.',
  bandMisses: 'doesn’t fit inside, so luck is less likely.',
  ends: { gloomy: 'Gloomier Reddit', happy: 'Happier Reddit', gloomyShort: 'Gloomier', happyShort: 'Happier' },
  /** The chart's name for screen readers: "58 records by Reddit’s mood… The line slopes down." */
  plotLabel: (count: number, view: View): string =>
    `${count} records by Reddit’s mood and how the stock did afterwards. The line slopes ${view === 'week' ? 'down' : 'up'}.`,
  /** The tuner under the chart is also a range input. */
  walkLabel: 'Step through the records, gloomiest to happiest',
  knob: {
    label: 'Background noise',
    group: 'Compare with',
    week: ['Just the price', 'Compared with the whole market', 'Compared with tech stocks'],
    quarter: ['Just the price', 'Compared with the whole market', 'Compared with similar stocks'],
  },
  luck: {
    heading: 'Is it just luck?',
    meter: 'Luck',
    text: 'How often pure chance would make a pattern this strong. We trust anything under 5%.',
    week: [
      'So close, but it just misses 5%.',
      'Under 5%, so we trust it.',
      'Our clearest result. Chance would rarely do this.',
    ],
    quarter: 'Far over 5%. Chance could easily do this.',
    trust: 'Trust it',
    dont: 'Don’t',
  },
} as const;

/** The value the chart plots for a record at a knob setting. */
export const valueAt = (play: Play, mix: Mix): number =>
  mix === 0 ? play.move : mix === 1 ? play.vsMarket : play.vsPeers;

/** "Reddit’s mood was 0.30. A week later the stock was 12.6% ahead of tech stocks overall." */
export function dotText(view: View, play: Play, mix: Mix): string {
  const v = valueAt(play, mix);
  const later = view === 'week' ? 'A week later' : 'Three months later';
  const size = `${Math.abs(v).toFixed(1)}%`;
  let what: string;
  if (mix === 0) {
    what = Math.abs(v) < 0.05 ? 'had barely moved' : `was ${v > 0 ? 'up' : 'down'} ${size}`;
  } else {
    const than = mix === 1 ? 'the whole market' : view === 'week' ? 'tech stocks overall' : 'similar stocks';
    what = Math.abs(v) < 0.05 ? `matched ${than}` : `was ${size} ${v > 0 ? 'ahead of' : 'behind'} ${than}`;
  }
  return `Reddit’s mood was ${moodText(play.mood)}. ${later} the stock ${what}.`;
}

/** The picked record's name for the tuner: "Tesla, week to June 5", "Eli Lilly, April to June". */
export const dotName = (play: Play): string =>
  isSingle(play)
    ? `${companyName[play.ticker]}, week to ${weekLabel(play.week)}`
    : `${companyName[play.ticker]}, April to June`;

/** The tag on the picked record. Phones show the name only. */
export function dotTag(play: Play, mix: Mix, short: boolean): string {
  const name = isSingle(play)
    ? `${companyName[play.ticker]}, ${weekLabel(play.week)}`
    : companyName[play.ticker];
  return short ? name : `${name}: ${signed(valueAt(play, mix))}%`;
}

/** Y-axis words. Phones use "+15%". */
export function axisText(v: number, mix: Mix, short: boolean): string {
  if (short) return `${v > 0 ? '+' : v < 0 ? MINUS : ''}${Math.abs(v)}%`;
  if (v === 0) return mix === 0 ? 'No change' : 'The same';
  if (mix === 0) return `${v > 0 ? 'Up' : 'Down'} ${Math.abs(v)}%`;
  return `${Math.abs(v)}% ${v > 0 ? 'better' : 'worse'}`;
}

/** The two averages under the chart. */
export function averages(view: View, mix: Mix): readonly { label: string; value: string }[] {
  const all = records(view);
  const mean = (from: number, to: number) =>
    all.slice(from, to).reduce((sum, play) => sum + valueAt(play, mix), 0) / (to - from);
  return view === 'week'
    ? [
        { label: 'Average after the 19 gloomiest', value: `${signed(mean(0, 19))}%` },
        { label: 'Average after the 19 happiest', value: `${signed(mean(39, 58))}%` },
      ]
    : [
        { label: 'Average after the 11 gloomiest', value: `${signed(mean(0, 11))}%` },
        { label: 'Average after the 12 happiest', value: `${signed(mean(11, 23))}%` },
      ];
}

export const chanceAt = (view: View, mix: Mix): number => chance[view][mix];

/* ---- 6. Dig through the crate ------------------------------------------------ */

export const crate = {
  heading: 'Dig through the crate',
  ask: 'Which companies was Reddit talking about?',
  text: marked(
    'All 23, most talked about first. Some posts name more than one company, so the counts overlap. Bluer covers mean a gloomier Reddit, pinker ones a happier one. Press the front cover to turn it over.',
    ['23', 'count'],
    ['Bluer', 'gloomy'],
    ['pinker', 'happy'],
  ),
  tag: '23 LPs',
  bars: { happy: 'Happy', neutral: 'Neutral', gloomy: 'Gloomy' },
  prev: 'Previous LP',
  next: 'Next LP',
  walk: 'Flip through the crate',
} as const;

/**
 * Official logo files, by ticker. Empty for now: the covers are original
 * drawings. A file added here shows on a cream panel in the lower part of
 * the cover. Don't draw logos by hand.
 */
export const logos: Partial<Record<Ticker, string>> = {};

/** An LP's button label: "Amazon, 91 posts, press to turn over". */
export function lpLabel(ticker: Ticker, total: number, front: boolean, turned: boolean): string {
  const name = `${companyName[ticker]}, ${total} posts`;
  if (!front) return name;
  return `${name}, ${turned ? 'showing the back' : 'press to turn over'}`;
}

/**
 * The back of the sleeve read aloud, since the button's label covers it:
 * "80 happy, 1 neutral and 10 gloomy posts."
 */
export const backText = (happy: number, neutral: number, gloomy: number): string =>
  `${happy} happy, ${neutral} neutral and ${gloomy} gloomy posts.`;

/** "91 posts. Reddit was happier about it than about most of the 23." */
export function crateText(ticker: Ticker, total: number): string {
  const rank = longPlayers.findIndex((lp) => lp.ticker === ticker);
  if (rank === 11) return `${total} posts. Reddit’s mood was right in the middle of the 23.`;
  return `${total} posts. Reddit was ${rank < 11 ? 'gloomier' : 'happier'} about it than about most of the 23.`;
}

/** Back of the sleeve: "July to September: it rose 2.6%. Tech stocks overall fell 5.3%." */
export function sleeveText(lp: LongPlayer): string {
  return `July to September: it ${didWhat(lp.move)}. ${peersOf(lp.ticker)} overall ${didWhat(lp.move - lp.vsPeers)}.`;
}

/* ---- 7. Two DJs --------------------------------------------------------------- */

export const djs = {
  heading: 'Two DJs, one stack of posts',
  ask: 'Would another tool hear the same mood?',
  text: 'We gave the same posts to RoBERTa, a tool trained on financial writing. Slide between the two. Taller bars mean more posts.',
  axis: ['Very gloomy', 'Neutral', 'Very happy'],
  vader: 'VADER hears a party. Most posts sound happy to it.',
  roberta: 'RoBERTa hears a split room, with big groups of gloomy, neutral and happy posts.',
  keys: { vader: 'VADER', roberta: 'RoBERTa' },
  fader: 'Crossfade from VADER to RoBERTa',
  /** The equalizer for screen readers, by which side the crossfader is on. */
  label: {
    vader: 'How VADER scored the posts. Most pile up at very happy.',
    roberta: 'How RoBERTa scored the posts. They pile up in three spots: very gloomy, neutral and very happy.',
  },
  note: marked(
    'They agreed on only 17 of every 40 posts. Our results use VADER’s moods. We didn’t rerun them with RoBERTa’s, and they could come out differently.',
    ['17', 'count'],
    ['40', 'count'],
  ),
} as const;

/* ---- 8. On the flip side -------------------------------------------------------- */

export const flipSide = {
  heading: 'On the flip side',
  sides: [
    {
      label: ['Side A', 'Mood first,', 'then price'],
      question: 'Side A: does Reddit’s mood hint at next week’s price?',
      text: marked(
        'A little, but upside down. The gloomier Reddit was about a stock, the better its next week tended to be. The link is weak, but it’s there.',
        ['gloomier', 'gloomy'],
        ['better', 'hit'],
      ),
      button: 'Flip it over',
    },
    {
      label: ['Side B', 'Price first,', 'then mood'],
      question: 'Side B: does a good week for a stock cheer Reddit up?',
      text: marked(
        'Maybe a little. Reddit was slightly happier after a stock did well, but not clearly enough to trust. Chance alone would do that at least 5% of the time.',
        ['happier', 'happy'],
      ),
      button: 'Back to Side A',
    },
  ],
} as const;

/* ---- 9. Out of order -------------------------------------------------------------- */

export const limits = {
  heading: 'Out of order',
  ask: 'What this project can’t tell you',
  items: [
    {
      title: 'It’s a small effect',
      text: 'Reddit’s mood explains about a tenth of what a stock did next, at best. News, earnings and everything else explain the rest.',
    },
    {
      title: 'It’s one season',
      text: 'We only looked at April to September 2023, and at five stocks for the one-week test. Another year could look different.',
    },
    {
      title: 'Two weeks are missing',
      text: 'Nvidia’s records A7 and A8 were too extreme, so we left them out. Both involve its 25% jump at the end of May.',
    },
    {
      title: 'It’s a link, not a cause',
      text: 'We can’t say Reddit moved the prices. Something else could be behind both. Please don’t trade on this.',
    },
  ],
  note: 'We read these numbers off our own charts, so they can be off by a hair.',
} as const;

/* ---- 10. Closing sign -------------------------------------------------------------- */

export const closing = {
  sign: 'Reddit’s favorites tend to flop the week after',
  text: 'Three months later, we couldn’t find a clear pattern at all.',
  credit: 'A group final at Occidental College by Eshan Prakash, Eduardo Rebollar and Aaron Good.',
  pullOff: 'Pull the chain to turn the sign off',
  pullOn: 'Pull the chain to turn the sign on',
  report: 'Read the report (PDF)',
  repo: 'View the code on GitHub',
  back: 'Back to all work',
} as const;
