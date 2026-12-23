/* =============================================================================
   Reddit Sentiment & Market Response: the numbers behind /work/reddit-sentiment.

   Source: the project's own charts. The repo has no raw data files, so weekly
   and three-month values were read off weekly_sentiment_to_returns.png and
   three_models_comparison.png (outliers removed), the old page's images, now
   only in git history (deleted in Phase 16). Correlations worked out from
   these values match the report's tables. If the CSVs turn up, replace the
   arrays below and keep the order: gloomiest first.
   ========================================================================== */

export type WeeklyTicker = 'NVDA' | 'TSLA' | 'AAPL' | 'GOOGL' | 'MSFT';
export type Ticker =
  | WeeklyTicker
  | 'AMZN' | 'META' | 'AMD' | 'INTC' | 'JPM' | 'BAC' | 'NFLX' | 'GS' | 'MS'
  | 'C' | 'ADBE' | 'WFC' | 'SCHW' | 'CRM' | 'ORCL' | 'LLY' | 'CVS' | 'PFE';

type Moves = {
  /** Average VADER score, −1 (gloomy) to +1 (happy). */
  mood: number;
  /** What the stock did next, in percent. */
  move: number;
  /** The same move minus the S&P 500 (SPY). */
  vsMarket: number;
  /** The same move minus its sector fund (XLK, XLF or XLV). Above 0 is a hit. */
  vsPeers: number;
};

/** One stock for one week. `week` 0 is the week to Monday, April 10, 2023; 11 is June 26. */
export type Single = Moves & { ticker: WeeklyTicker; week: number };
/** One company for April to June 2023, then its move from July to September. */
export type LongPlayer = Moves & { ticker: Ticker };

/** 58 singles, gloomiest first. Nvidia weeks 6 and 7 (A7, A8) were removed as outliers. */
export const singles: readonly Single[] = [
  { ticker: 'NVDA', week: 2, mood: -0.14, move: 6.91, vsMarket: 6.21, vsPeers: 4.31 },
  { ticker: 'TSLA', week: 3, mood: -0.038, move: 6.17, vsMarket: 6.82, vsPeers: 6.01 },
  { ticker: 'NVDA', week: 1, mood: 0, move: 0.14, vsMarket: 0.47, vsPeers: 1.54 },
  { ticker: 'TSLA', week: 0, mood: 0.159, move: 1.37, vsMarket: 0.33, vsPeers: 1.24 },
  { ticker: 'AAPL', week: 10, mood: 0.206, move: 0.2, vsMarket: 2.01, vsPeers: 3.32 },
  { ticker: 'MSFT', week: 2, mood: 0.21, move: 8.45, vsMarket: 7.75, vsPeers: 5.85 },
  { ticker: 'MSFT', week: 1, mood: 0.227, move: -2.43, vsMarket: -2.12, vsPeers: -1.04 },
  { ticker: 'TSLA', week: 9, mood: 0.265, move: 4.28, vsMarket: 2.59, vsPeers: 2.18 },
  { ticker: 'AAPL', week: 7, mood: 0.286, move: 2.38, vsMarket: 0.69, vsPeers: 1.68 },
  { ticker: 'AAPL', week: 9, mood: 0.293, move: 0.61, vsMarket: -1.07, vsPeers: -1.49 },
  { ticker: 'TSLA', week: 8, mood: 0.304, move: 14.82, vsMarket: 13.24, vsPeers: 12.6 },
  { ticker: 'NVDA', week: 3, mood: 0.313, move: 0.82, vsMarket: 1.5, vsPeers: 0.67 },
  { ticker: 'NVDA', week: 9, mood: 0.323, move: 8.14, vsMarket: 6.45, vsPeers: 6.03 },
  { ticker: 'AAPL', week: 4, mood: 0.333, move: -0.7, vsMarket: -0.75, vsPeers: -1.38 },
  { ticker: 'AAPL', week: 8, mood: 0.344, move: 2.35, vsMarket: 0.79, vsPeers: 0.13 },
  { ticker: 'TSLA', week: 11, mood: 0.362, move: 6.83, vsMarket: 5.28, vsPeers: 4.62 },
  { ticker: 'TSLA', week: 10, mood: 0.369, move: -7.49, vsMarket: -5.66, vsPeers: -4.37 },
  { ticker: 'MSFT', week: 9, mood: 0.38, move: 3.16, vsMarket: 1.47, vsPeers: 1.06 },
  { ticker: 'AAPL', week: 5, mood: 0.384, move: 1.24, vsMarket: -0.17, vsPeers: -2.43 },
  { ticker: 'TSLA', week: 6, mood: 0.405, move: 2.27, vsMarket: 1.98, vsPeers: -2.16 },
  { ticker: 'TSLA', week: 5, mood: 0.416, move: 13.54, vsMarket: 12.14, vsPeers: 9.88 },
  { ticker: 'MSFT', week: 0, mood: 0.454, move: -0.19, vsMarket: -1.26, vsPeers: -0.33 },
  { ticker: 'NVDA', week: 11, mood: 0.454, move: 0.46, vsMarket: -1.07, vsPeers: -1.74 },
  { ticker: 'GOOGL', week: 4, mood: 0.457, move: 8.11, vsMarket: 8.04, vsPeers: 7.42 },
  { ticker: 'AAPL', week: 0, mood: 0.463, move: 1.97, vsMarket: 0.91, vsPeers: 1.83 },
  { ticker: 'GOOGL', week: 11, mood: 0.463, move: 0.63, vsMarket: -0.9, vsPeers: -1.57 },
  { ticker: 'MSFT', week: 5, mood: 0.487, move: 4.02, vsMarket: 2.62, vsPeers: 0.36 },
  { ticker: 'NVDA', week: 10, mood: 0.512, move: -4.84, vsMarket: -3, vsPeers: -1.7 },
  { ticker: 'MSFT', week: 11, mood: 0.514, move: 1.94, vsMarket: 0.42, vsPeers: -0.24 },
  { ticker: 'TSLA', week: 1, mood: 0.533, move: -13.09, vsMarket: -12.76, vsPeers: -11.69 },
  { ticker: 'GOOGL', week: 10, mood: 0.545, move: -4.21, vsMarket: -2.39, vsPeers: -1.09 },
  { ticker: 'NVDA', week: 8, mood: 0.55, move: 0.8, vsMarket: -0.77, vsPeers: -1.4 },
  { ticker: 'TSLA', week: 7, mood: 0.579, move: 12.67, vsMarket: 10.97, vsPeers: 11.96 },
  { ticker: 'AAPL', week: 6, mood: 0.599, move: 0.7, vsMarket: 0.42, vsPeers: -3.73 },
  { ticker: 'MSFT', week: 7, mood: 0.605, move: 0.92, vsMarket: -0.77, vsPeers: 0.21 },
  { ticker: 'NVDA', week: 5, mood: 0.614, move: 7.69, vsMarket: 6.28, vsPeers: 4.02 },
  { ticker: 'MSFT', week: 10, mood: 0.631, move: -4.03, vsMarket: -2.19, vsPeers: -0.88 },
  { ticker: 'MSFT', week: 6, mood: 0.655, move: 3.65, vsMarket: 3.35, vsPeers: -0.8 },
  { ticker: 'GOOGL', week: 2, mood: 0.658, move: 1.17, vsMarket: 0.47, vsPeers: -1.42 },
  { ticker: 'GOOGL', week: 7, mood: 0.658, move: 1.14, vsMarket: -0.56, vsPeers: 0.43 },
  { ticker: 'GOOGL', week: 9, mood: 0.673, move: -0.1, vsMarket: -1.78, vsPeers: -2.18 },
  { ticker: 'GOOGL', week: 6, mood: 0.678, move: -0.35, vsMarket: -0.66, vsPeers: -4.78 },
  { ticker: 'MSFT', week: 3, mood: 0.683, move: 1.01, vsMarket: 1.67, vsPeers: 0.85 },
  { ticker: 'NVDA', week: 0, mood: 0.69, move: -2.08, vsMarket: -3.15, vsPeers: -2.23 },
  { ticker: 'TSLA', week: 2, mood: 0.692, move: -0.43, vsMarket: -1.13, vsPeers: -3.02 },
  { ticker: 'AAPL', week: 3, mood: 0.697, move: 2.32, vsMarket: 2.96, vsPeers: 2.15 },
  { ticker: 'GOOGL', week: 3, mood: 0.702, move: 0.54, vsMarket: 1.21, vsPeers: 0.38 },
  { ticker: 'GOOGL', week: 8, mood: 0.702, move: -1.88, vsMarket: -3.43, vsPeers: -4.09 },
  { ticker: 'GOOGL', week: 1, mood: 0.73, move: 0.01, vsMarket: 0.32, vsPeers: 1.4 },
  { ticker: 'AAPL', week: 2, mood: 0.732, move: 2.58, vsMarket: 1.89, vsPeers: -0.01 },
  { ticker: 'GOOGL', week: 5, mood: 0.743, move: 7.32, vsMarket: 5.94, vsPeers: 3.66 },
  { ticker: 'TSLA', week: 4, mood: 0.744, move: -3.16, vsMarket: -3.24, vsPeers: -3.84 },
  { ticker: 'MSFT', week: 8, mood: 0.778, move: -1.21, vsMarket: -2.78, vsPeers: -3.43 },
  { ticker: 'GOOGL', week: 0, mood: 0.779, move: -0.44, vsMarket: -1.51, vsPeers: -0.59 },
  { ticker: 'AAPL', week: 1, mood: 0.829, move: 0.06, vsMarket: 0.37, vsPeers: 1.47 },
  { ticker: 'MSFT', week: 4, mood: 0.85, move: 0.27, vsMarket: 0.21, vsPeers: -0.42 },
  { ticker: 'AAPL', week: 11, mood: 0.876, move: 2.34, vsMarket: 0.79, vsPeers: 0.13 },
  { ticker: 'NVDA', week: 4, mood: 0.882, move: -0.66, vsMarket: -0.75, vsPeers: -1.36 },
];

/** 23 LPs, gloomiest first. */
export const longPlayers: readonly LongPlayer[] = [
  { ticker: 'WFC', mood: 0.168, move: -5.1, vsMarket: -1.8, vsPeers: -3.4 },
  { ticker: 'SCHW', mood: 0.306, move: -4.5, vsMarket: -1.2, vsPeers: -2.8 },
  { ticker: 'ORCL', mood: 0.358, move: -9.3, vsMarket: -5.9, vsPeers: -4 },
  { ticker: 'TSLA', mood: 0.371, move: -10.6, vsMarket: -7.3, vsPeers: -5.3 },
  { ticker: 'META', mood: 0.4, move: 5, vsMarket: 8.3, vsPeers: 10.3 },
  { ticker: 'BAC', mood: 0.415, move: -5.5, vsMarket: -2.1, vsPeers: -3.7 },
  { ticker: 'AAPL', mood: 0.425, move: -10.9, vsMarket: -7.6, vsPeers: -5.6 },
  { ticker: 'GS', mood: 0.437, move: -0.1, vsMarket: 3.2, vsPeers: 1.6 },
  { ticker: 'INTC', mood: 0.447, move: 6.1, vsMarket: 9.4, vsPeers: 11.4 },
  { ticker: 'MS', mood: 0.456, move: -4.6, vsMarket: -1.3, vsPeers: -2.9 },
  { ticker: 'NVDA', mood: 0.458, move: 2.6, vsMarket: 5.9, vsPeers: 7.9 },
  { ticker: 'JPM', mood: 0.465, move: -0.4, vsMarket: 2.9, vsPeers: 1.3 },
  { ticker: 'AMD', mood: 0.509, move: -11.2, vsMarket: -7.9, vsPeers: -5.9 },
  { ticker: 'MSFT', mood: 0.542, move: -6.4, vsMarket: -3, vsPeers: -1.1 },
  { ticker: 'NFLX', mood: 0.567, move: -14.5, vsMarket: -11.1, vsPeers: -9.2 },
  { ticker: 'GOOGL', mood: 0.625, move: 9.1, vsMarket: 12.5, vsPeers: 14.4 },
  { ticker: 'AMZN', mood: 0.628, move: -2.4, vsMarket: 0.9, vsPeers: 2.9 },
  { ticker: 'C', mood: 0.633, move: -11, vsMarket: -7.6, vsPeers: -9.3 },
  { ticker: 'PFE', mood: 0.727, move: -8.5, vsMarket: -5.2, vsPeers: -6.7 },
  { ticker: 'ADBE', mood: 0.753, move: 5.1, vsMarket: 8.4, vsPeers: 10.4 },
  { ticker: 'CVS', mood: 0.806, move: 0.9, vsMarket: 4.2, vsPeers: 2.7 },
  { ticker: 'LLY', mood: 0.818, move: 16.7, vsMarket: 20, vsPeers: 18.5 },
  { ticker: 'CRM', mood: 0.833, move: -4.2, vsMarket: -0.9, vsPeers: 1.1 },
];

/** Posts about each company, most talked about first. One post can name several companies. */
export const postCounts: readonly {
  ticker: Ticker;
  happy: number;
  neutral: number;
  gloomy: number;
  total: number;
}[] = [
  { ticker: 'NVDA', happy: 143, neutral: 36, gloomy: 27, total: 206 },
  { ticker: 'TSLA', happy: 129, neutral: 39, gloomy: 33, total: 201 },
  { ticker: 'AAPL', happy: 135, neutral: 35, gloomy: 27, total: 197 },
  { ticker: 'GOOGL', happy: 140, neutral: 5, gloomy: 22, total: 167 },
  { ticker: 'MSFT', happy: 87, neutral: 4, gloomy: 21, total: 112 },
  { ticker: 'AMZN', happy: 80, neutral: 1, gloomy: 10, total: 91 },
  { ticker: 'META', happy: 52, neutral: 7, gloomy: 13, total: 72 },
  { ticker: 'AMD', happy: 45, neutral: 5, gloomy: 10, total: 60 },
  { ticker: 'INTC', happy: 38, neutral: 7, gloomy: 9, total: 54 },
  { ticker: 'JPM', happy: 36, neutral: 1, gloomy: 16, total: 53 },
  { ticker: 'BAC', happy: 24, neutral: 1, gloomy: 8, total: 33 },
  { ticker: 'NFLX', happy: 22, neutral: 5, gloomy: 3, total: 30 },
  { ticker: 'GS', happy: 19, neutral: 4, gloomy: 6, total: 29 },
  { ticker: 'MS', happy: 18, neutral: 0, gloomy: 8, total: 26 },
  { ticker: 'C', happy: 20, neutral: 0, gloomy: 4, total: 24 },
  { ticker: 'ADBE', happy: 22, neutral: 1, gloomy: 1, total: 24 },
  { ticker: 'WFC', happy: 10, neutral: 0, gloomy: 6, total: 16 },
  { ticker: 'SCHW', happy: 8, neutral: 3, gloomy: 2, total: 13 },
  { ticker: 'CRM', happy: 12, neutral: 1, gloomy: 0, total: 13 },
  { ticker: 'ORCL', happy: 8, neutral: 2, gloomy: 3, total: 13 },
  { ticker: 'LLY', happy: 8, neutral: 1, gloomy: 0, total: 9 },
  { ticker: 'CVS', happy: 7, neutral: 0, gloomy: 1, total: 8 },
  { ticker: 'PFE', happy: 7, neutral: 0, gloomy: 1, total: 8 },
];

/** Posts per score band, −1 to +1 in 30 even bands. Read off distribution_comparison.png. */
export const vaderBands: readonly number[] = [14, 7, 8, 16, 16, 14, 7, 8, 10, 11, 16, 4, 5, 7, 142, 5, 6, 10, 26, 22, 16, 41, 18, 22, 24, 31, 29, 72, 59, 246];
export const robertaBands: readonly number[] = [212, 7, 8, 8, 3, 2, 4, 5, 4, 3, 4, 8, 6, 9, 52, 259, 10, 5, 4, 4, 3, 3, 3, 3, 6, 2, 2, 7, 5, 259];

/** How often chance alone would make a pattern this strong, in percent (the report's p-values). */
export const chance = {
  /** Just the price, against the market, against peers. */
  week: [5.3, 2.9, 1.0],
  quarter: [14.8, 14.8, 14.3],
} as const;
