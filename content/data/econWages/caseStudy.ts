/* =============================================================================
   AI & Developer Wages — data layer (real figures from the paper + Stata log).
   Ported verbatim from design_handoff_ai_wages_broadsheet/design-source/
   econ-wages/ew-data.js into typed TS for the bespoke broadsheet case study.

   Source: Eduardo Rebollar, "The Effect of AI Tools on Developer Wages by
   Experience Level," Econ 272 Final Project, Occidental College, May 2026.
   Dataset: 2025 Stack Overflow Annual Developer Survey (analytic N = 17,498).
   All coefficients below are taken verbatim from the paper's main regression.
   ========================================================================== */

export type RegressionRow = {
  key: string;
  /** Greek symbol (β₁ … β₇). */
  sym: string;
  label: string;
  /** Coefficient. */
  b: number;
  /** Standard error. */
  se: number;
  /** t-statistic. */
  t: number;
  /** Significant at one-sided 5%. */
  sig: boolean;
  /** The interaction term of interest (highlighted row / ringed dot). */
  interest?: boolean;
  /** Plain-English gloss for the "levers" ledger. */
  note?: string;
};

export type LiteratureBrief = {
  authors: string;
  year: number;
  finding: string;
  /**
   * Timeline era. Drives the chronological grouping + node styling in
   * WageTimeline: `wage` = pre-AI wage-structure priors, `theory` = the paper
   * framing the empirical question, `ai` = the recent AI-productivity wave.
   */
  kind: 'wage' | 'theory' | 'ai';
  /** Method + scale tag for the timeline's right rail, e.g. "RCT · 95 devs". */
  method: string;
};

export const meta = {
  title: 'The Effect of AI Tools on Developer Wages',
  subtitle: 'by Experience Level',
  author: 'Eduardo Rebollar',
  affiliation: 'Occidental College',
  course: 'Econ 272',
  term: 'Spring 2026',
  date: 'May 2026',
  dataset: '2025 Stack Overflow Annual Developer Survey',
  n: 17498,
  rawResponses: 49000,
  countries: 177,
  links: {
    // Conventional public asset paths — replace with the real PDFs once added
    // under public/projects/econometrics-final/ (see Known follow-ups).
    paper: '/projects/econometrics-final/paper.pdf',
    slides: '/projects/econometrics-final/slides.pdf',
  },
} as const;

/** One-line framing used as the standfirst / abstract hook. */
export const thesis =
  'I expected AI to help juniors most — the productivity literature is unanimous on that. ' +
  'The wage data says the opposite: AI complements experience rather than substituting for it. ' +
  'The payoff is concentrated among senior developers.';

/** Main regression (paper's reported figures). */
export const main = {
  n: 17498,
  r2: 0.353,
  f: 1364.98,
  df: '7, 17,490',
  rootMSE: 0.912,
  cons: 9.512,
  consSE: 0.037,
  consT: 258.1,
  rows: [
    {
      key: 'ai', sym: 'β₁', label: 'Uses AI tools',
      b: -0.148, se: 0.032, t: -4.7, sig: false,
      note: 'At zero years of experience, AI users earn 14.8% less. Signed against the hypothesis, so n.s. one-sided.',
    },
    {
      key: 'exp', sym: 'β₂', label: 'Years of experience',
      b: 0.02, se: 0.002, t: 12.8, sig: true,
      note: 'Each year of experience pays ~2.0% for a non-AI developer.',
    },
    {
      key: 'ai_exp', sym: 'β₃', label: 'AI × Experience',
      b: 0.013, se: 0.002, t: 7.06, sig: true, interest: true,
      note: 'The coefficient of interest. Each year is worth 1.3pp MORE for AI users — 3.3% vs 2.0%.',
    },
    {
      key: 'edu', sym: 'β₄', label: "Bachelor's degree or higher",
      b: 0.184, se: 0.018, t: 10.33, sig: true,
      note: 'A degree is associated with ~18.4% higher pay.',
    },
    {
      key: 'size', sym: 'β₅', label: 'Firm has 1,000+ employees',
      b: 0.274, se: 0.015, t: 18.7, sig: true,
      note: 'Large firms pay ~27.4% more — echoes Brown & Medoff (1989).',
    },
    {
      key: 'industry', sym: 'β₆', label: 'Software-development firm',
      b: 0.011, se: 0.014, t: 0.8, sig: false,
      note: 'The only insignificant control. Country and Size absorb its variation.',
    },
    {
      key: 'country', sym: 'β₇', label: 'High-income country',
      b: 1.318, se: 0.018, t: 74.74, sig: true,
      note: 'The single biggest predictor — ~131.8% higher. Echoes Freeman & Oostendorp (2000).',
    },
  ] satisfies RegressionRow[],
} as const;

/** Descriptive statistics of the analytic sample (who is in the data). */
export const sample = {
  developers: meta.n, // 17,498 respondents in the analytic sample
  countries: meta.countries, // 177 countries represented
  useAiPct: 81, // % who use AI tools in their workflow
  useAiDailyPct: 49, // % who use AI tools daily
  medianExpYrs: 13.2, // median years of professional coding experience
  r2Pct: Math.round(main.r2 * 100), // 35% — variance in log wage the model explains
} as const;

export type SummaryRow = {
  /** Join key — matches a main-regression row's `key` (or 'salary' for the
      dependent variable, which has no coefficient). */
  key: string;
  label: string;
  /** Sample mean. */
  mean: number;
  /** Standard deviation. */
  sd: number;
  /** Minimum. */
  min: number;
  /** Maximum. */
  max: number;
  /** Decimals for min/max (mean & SD always show 3). Defaults to 0. */
  dec?: number;
};

/** Table 2 — summary statistics of the analytic sample. Keys join to `main.rows`
    so the descriptives can be merged into the regression table. */
export const summary: SummaryRow[] = [
  { key: 'salary', label: 'Log annual salary', mean: 11.083, sd: 1.134, min: 4.625, max: 14.732, dec: 3 },
  { key: 'ai', label: 'Uses AI tools', mean: 0.814, sd: 0.389, min: 0, max: 1 },
  { key: 'exp', label: 'Years experience', mean: 13.21, sd: 9.32, min: 1, max: 58 },
  { key: 'ai_exp', label: 'AI × Experience', mean: 10.402, sd: 9.547, min: 0, max: 58 },
  { key: 'edu', label: 'Degree+', mean: 0.814, sd: 0.389, min: 0, max: 1 },
  { key: 'size', label: 'Large firm', mean: 0.353, sd: 0.478, min: 0, max: 1 },
  { key: 'industry', label: 'Software industry', mean: 0.456, sd: 0.498, min: 0, max: 1 },
  { key: 'country', label: 'High-income', mean: 0.794, sd: 0.405, min: 0, max: 1 },
];

/** The headline interaction result. */
export const result = {
  nonAi: 2.0, // % per year of experience, non-AI users
  ai: 3.3, // % per year, AI users
  gapPct: 65, // AI users' per-year return is ~65% larger
  beta1: -0.148, // AI level effect at zero experience
  beta3: 0.013, // per-year interaction
  breakeven: 11.38, // years where total AI effect crosses zero
} as const;

/** Literature the paper builds on / argues against. */
export const literature: LiteratureBrief[] = [
  {
    authors: 'Acemoglu & Restrepo', year: 2018, kind: 'theory', method: 'Theory',
    finding:
      'Automation can substitute for labor on routine tasks OR complement experienced workers on the complex ones. Theory alone can’t say which force dominates — it has to be tested.',
  },
  {
    authors: 'Brynjolfsson, Li & Raymond', year: 2025, kind: 'ai', method: 'Field · 5,000+ agents',
    finding:
      'Across 5,000+ support agents, an AI assistant lifted productivity 14% overall — but 34% for novices and near zero for veterans, passing senior know-how down to juniors.',
  },
  {
    authors: 'Peng et al.', year: 2023, kind: 'ai', method: 'RCT · 95 devs',
    finding:
      'In a randomized trial, 95 developers given GitHub Copilot built an HTTP server 55.8% faster than the control group — and the least-experienced coders gained the most.',
  },
  {
    authors: 'Cui et al.', year: 2024, kind: 'ai', method: 'Field · ~2,000 devs',
    finding:
      'In a field experiment across ~2,000 developers at Microsoft and Accenture, Copilot raised weekly pull requests by 13–22% — and junior engineers benefited the most.',
  },
  {
    authors: 'Brown & Medoff', year: 1989, kind: 'wage', method: 'Cross-section · US wages',
    finding:
      'Larger employers pay systematically higher wages, even for otherwise-identical workers doing the same job — a persistent size premium that motivates the firm-size control.',
  },
  {
    authors: 'Freeman & Oostendorp', year: 2000, kind: 'wage', method: 'Panel · cross-country',
    finding:
      'Comparing occupational pay across a broad panel of countries, they find national location dominates wage variation — the gap that motivates the country control.',
  },
];

/* -------------------------------------------------------------------------
   Chart geometry helpers — the signature visualizations.
   ------------------------------------------------------------------------- */

/** Experience-return lines: wage premium vs years, for the two groups.
    non-AI: y = 0.020·x ; AI: y = -0.148 + 0.033·x ; they cross at x = 11.38. */
export function returnLines(xmax = 40) {
  const nonAi: { x: number; y: number }[] = [];
  const ai: { x: number; y: number }[] = [];
  for (let x = 0; x <= xmax; x++) {
    nonAi.push({ x, y: 0.02 * x });
    ai.push({ x, y: -0.148 + 0.033 * x });
  }
  return { nonAi, ai, breakeven: 11.38, xmax };
}

/** Net AI effect on log wage at a given experience: -0.148 + 0.013·x. */
export function netEffect(x: number): number {
  return -0.148 + 0.013 * x;
}

/* ---- number formatters --------------------------------------------------- */
export const fmt = (n: number, d = 0): string =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Signed to a fixed number of decimals, using a true minus glyph. */
export const signed = (n: number, d = 3): string =>
  (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(d);

export const caseStudy = { meta, thesis, main, sample, result, literature } as const;
