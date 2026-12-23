import { cn } from '@/lib/cn';
import {
  companyName,
  isHit,
  machine,
  moodLevel,
  outOfOrderLabel,
  records,
  singleCode,
  stripCode,
  stripLabel,
  weekLabel,
  weeklyTickers,
  type Play,
  type View,
} from '@/content/data/redditSentiment/caseStudy';
import { singles } from '@/content/data/redditSentiment/records';
import { Reveal } from './Reveal';

/** Each stock's row of 12 weeks: the record's place in the sorted list, or −1 if it's missing. */
const WEEKS = weeklyTickers.map((ticker) =>
  Array.from({ length: 12 }, (_, week) =>
    singles.findIndex((s) => s.ticker === ticker && s.week === week),
  ),
);

type StripsProps = {
  view: View;
  /** The record on the platter. */
  at: number;
  /** The row of singles on show, 0 to 4 (A to E). */
  stock: number;
  played: ReadonlySet<number>;
  onStock: (stock: number) => void;
  onPick: (i: number) => void;
};

/** Five dots, filled by mood. Drawn, not typed: ● and ○ aren't in the page
    font, and each system's stand-in draws them at a different size. */
function MoodDots({ mood }: { mood: number }) {
  const filled = moodLevel(mood);
  return (
    <span className="rs-strip-m" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => (
        <i key={k} className={k < filled ? 'rs-dot rs-dot--on' : 'rs-dot'} />
      ))}
    </span>
  );
}

/** Hit or flop once played; undefined until then. */
const resultOf = (play: Play, played: boolean): boolean | undefined =>
  played ? isHit(play) : undefined;

/**
 * The title strips, like the labels on a real jukebox. Singles show A to E
 * keys (one per stock) over that stock's 12 weeks; LPs show all 23 companies.
 * Played strips turn gold (hit) or pale blue (flop). A7 and A8, the two
 * Nvidia weeks left out of the study, are out of order.
 */
export function TitleStrips({ view, at, stock, played, onStock, onPick }: StripsProps) {
  if (view === 'quarter') {
    return (
      <div className="rs-lps" role="group" aria-label={machine.companiesLabel}>
        {records('quarter').map((lp, i) => {
          const hit = resultOf(lp, played.has(i));
          return (
            <button
              key={lp.ticker}
              type="button"
              className={cn('rs-strip', hit === true && 'rs-strip--hit', hit === false && 'rs-strip--flop')}
              aria-pressed={i === at}
              aria-label={stripLabel(lp, hit)}
              onClick={() => onPick(i)}
            >
              <span>{stripCode(lp.ticker, hit)}</span>
              <span className="rs-strip-d">{companyName[lp.ticker]}</span>
              <MoodDots mood={lp.mood} />
            </button>
          );
        })}
      </div>
    );
  }

  const ticker = weeklyTickers[stock] ?? weeklyTickers[0];
  return (
    <div className="rs-singles">
      <div className="rs-row rs-letters" role="group" aria-label={machine.stocksLabel}>
        <div className="rs-row">
          {weeklyTickers.map((t, k) => (
            <button
              key={t}
              type="button"
              className="rs-key"
              aria-pressed={k === stock}
              onClick={() => onStock(k)}
            >
              {'ABCDE'.charAt(k)} {companyName[t]}
            </button>
          ))}
        </div>
        <Reveal soft className="rs-dim rs-dots-key">
          {machine.dotsKey}
        </Reveal>
      </div>
      <div className="rs-strips" role="group" aria-label={machine.weeksLabel}>
        {(WEEKS[stock] ?? []).map((i, week) => {
          const code = singleCode(ticker, week);
          const single = singles[i];
          if (!single) {
            return (
              <button key={week} type="button" className="rs-strip" disabled aria-label={outOfOrderLabel(code)}>
                <span>{code}</span>
                <span className="rs-strip-d">{weekLabel(week)}</span>
                <span className="rs-strip-m">{machine.outOfOrder}</span>
              </button>
            );
          }
          const hit = resultOf(single, played.has(i));
          return (
            <button
              key={week}
              type="button"
              className={cn('rs-strip', hit === true && 'rs-strip--hit', hit === false && 'rs-strip--flop')}
              aria-pressed={i === at}
              aria-label={stripLabel(single, hit)}
              onClick={() => onPick(i)}
            >
              <span>{stripCode(code, hit)}</span>
              <span className="rs-strip-d">{weekLabel(week)}</span>
              <MoodDots mood={single.mood} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
