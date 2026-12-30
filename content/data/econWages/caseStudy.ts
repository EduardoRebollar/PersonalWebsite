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
  /** Coefficient, in log points. As a percent it's (e^b − 1) × 100, which is close to
      b × 100 only when b is small. */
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
  countries: 177, // in the full survey; see `sample` for the developers analyzed
  links: {
    // Conventional public asset paths — replace with the real PDFs once added
    // under public/projects/econometrics-final/ (see Known follow-ups).
    paper: '/projects/econometrics-final/paper.pdf',
    slides: '/projects/econometrics-final/slides.pdf',
    work: '/#work',
  },
} as const;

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
      note: 'At the start of a career, AI users earn 13.8% less than non-users. This points the opposite way from the prediction, so the one-sided test doesn’t count it.',
    },
    {
      key: 'exp', sym: 'β₂', label: 'Years of experience',
      b: 0.02, se: 0.002, t: 12.8, sig: true,
      note: 'For developers who don’t use AI, each year of experience adds about 2.0% to pay.',
    },
    {
      key: 'ai_exp', sym: 'β₃', label: 'AI × Experience',
      b: 0.013, se: 0.002, t: 7.06, sig: true, interest: true,
      note: 'The key result. For AI users, each year adds 1.3 points more: 3.3% a year instead of 2.0%.',
    },
    {
      key: 'edu', sym: 'β₄', label: "Bachelor's degree or higher",
      b: 0.184, se: 0.018, t: 10.33, sig: true,
      note: 'Having a degree goes with about 20.2% higher pay.',
    },
    {
      key: 'size', sym: 'β₅', label: 'Company has 1,000+ employees',
      b: 0.274, se: 0.015, t: 18.7, sig: true,
      note: 'Big companies pay about 31.5% more, matching Brown & Medoff (1989).',
    },
    {
      key: 'industry', sym: 'β₆', label: 'Works at a software company',
      b: 0.011, se: 0.014, t: 0.8, sig: false,
      note: 'No clear effect once country and company size are taken into account.',
    },
    {
      key: 'country', sym: 'β₇', label: 'Lives in a high-income country',
      b: 1.318, se: 0.018, t: 74.74, sig: true,
      note: 'The biggest factor by far: about 274% higher pay, matching Freeman & Oostendorp (2000).',
    },
  ] satisfies RegressionRow[],
} as const;

/** Descriptive statistics of the analytic sample (who is in the data). */
export const sample = {
  developers: meta.n, // 17,498 respondents in the analytic sample
  // Counted in the final dataset, leaving out "Nomadic" and the second spellings of
  // South Korea and Moldova. The paper's 177 is for all 49,000 survey responses.
  countries: 147,
  useAiPct: 81, // % who use AI tools in their workflow
  useAiDailyPct: 49, // % who use AI tools daily
  meanExpYrs: 13.2, // mean years of professional work experience (the survey's WorkExp)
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
  beta1: -0.148, // AI level effect at zero experience, in log points (−13.8% of pay)
  beta3: 0.013, // per-year interaction
  breakeven: 11.38, // years where total AI effect crosses zero
} as const;

/** Literature the paper builds on / argues against. */
export const literature: LiteratureBrief[] = [
  {
    authors: 'Acemoglu & Restrepo', year: 2018, kind: 'theory', method: 'Theory',
    finding:
      'Automation can either replace workers on routine tasks or help experienced workers do the hard ones better. Theory can’t say which wins; you have to check the data.',
  },
  {
    authors: 'Brynjolfsson, Li & Raymond', year: 2025, kind: 'ai', method: 'Field study · 5,000+ agents',
    finding:
      'Among 5,000+ customer-support agents, an AI assistant raised productivity 14% overall: 34% for new agents and almost nothing for veterans. It passed senior know-how down to juniors.',
  },
  {
    authors: 'Peng et al.', year: 2023, kind: 'ai', method: 'Randomized trial · 95 devs',
    finding:
      'Researchers split 95 developers at random. The ones given GitHub Copilot built a web server 55.8% faster than the rest, and the least-experienced coders gained the most.',
  },
  {
    authors: 'Cui et al.', year: 2024, kind: 'ai', method: 'Field study · ~2,000 devs',
    finding:
      'Across about 2,000 developers at Microsoft and Accenture, Copilot raised weekly output (pull requests) by 13–22%, and junior engineers gained the most.',
  },
  {
    authors: 'Brown & Medoff', year: 1989, kind: 'wage', method: 'US wage data',
    finding:
      'Big employers pay more than small ones, even for the same kind of worker doing the same job. That’s why the model accounts for company size.',
  },
  {
    authors: 'Freeman & Oostendorp', year: 2000, kind: 'wage', method: 'Pay across countries',
    finding:
      'Comparing the same jobs across many countries, where you work matters more for pay than almost anything else. That’s why the model accounts for country.',
  },
];

/* -------------------------------------------------------------------------
   Chart geometry helpers — the signature visualizations.
   ------------------------------------------------------------------------- */

/** What a change in log pay means as a share of pay: 1.318 → 2.736, or +273.6%. */
export const payChange = (logPoints: number): number => Math.expm1(logPoints);

/** The two lines in log pay, compared with a non-AI developer at year zero. They
    cross at 11.38 years. Turn them into percentages with `payChange`. */
export const logPay = {
  ai: (years: number): number => -0.148 + 0.033 * years,
  nonAi: (years: number): number => 0.02 * years,
};

/** How far AI users' pay is ahead of non-users' with the same experience, as a share. */
export function netEffect(years: number): number {
  return payChange(-0.148 + 0.013 * years);
}

/* ---- number formatters --------------------------------------------------- */
export const fmt = (n: number, d = 0): string =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Signed to a fixed number of decimals, using a true minus glyph. */
export const signed = (n: number, d = 3): string =>
  (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(d);
