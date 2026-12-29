'use client';

import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { controlUse } from '@/content/data/interactivity/caseStudy';

/** The charts whose color key is a control that nothing marks as one. */
const KEYS = ['heatmap', 'scatter', 'map'] as const;
export type HiddenKey = (typeof KEYS)[number];

type Hunt = {
  /** The bands picked in each key, by index. */
  picked: Readonly<Record<HiddenKey, readonly number[]>>;
  /** The keys somebody has pressed by themselves. */
  found: readonly HiddenKey[];
  /** "Show me where" was pressed, so every key is marked. */
  shown: boolean;
  pick: (key: HiddenKey, band: number) => void;
  showAll: () => void;
};

const HuntContext = createContext<Hunt | null>(null);

export function useHunt(): Hunt {
  const hunt = useContext(HuntContext);
  if (!hunt) throw new Error('useHunt needs a <KeyHunt> around it');
  return hunt;
}

/**
 * The hunt for the three unmarked controls. The score, the keys and the charts
 * they highlight are spread over the room, so they share it through context,
 * and the server still lays out the room and draws the charts.
 */
export function KeyHunt({ children }: { children: ReactNode }) {
  const [picked, setPicked] = useState<Hunt['picked']>({ heatmap: [], scatter: [], map: [] });
  const [found, setFound] = useState<readonly HiddenKey[]>([]);
  const [shown, setShown] = useState(false);

  const pick = (key: HiddenKey, band: number) => {
    setPicked((now) => ({
      ...now,
      [key]: now[key].includes(band) ? now[key].filter((b) => b !== band) : [...now[key], band],
    }));
    // Once they've been shown, there's nothing left to find.
    if (!shown) setFound((now) => (now.includes(key) ? now : [...now, key]));
  };

  return (
    <HuntContext value={{ picked, found, shown, pick, showAll: () => setShown(true) }}>{children}</HuntContext>
  );
}

/** How many of the three have been found, and the way out for anyone who gives up. */
export function HuntScore() {
  const { score } = controlUse;
  const { found, shown, showAll } = useHunt();
  const line = useRef<HTMLParagraphElement>(null);
  const isOver = shown || found.length === KEYS.length;

  const giveUp = () => {
    showAll();
    // The button goes away, so the keyboard's place moves to the answer instead of being lost.
    line.current?.focus({ preventScroll: true });
  };

  const meaning = () => {
    if (shown) return score.shown;
    if (found.length === KEYS.length) return score.all;
    return found.length ? score.some : score.none;
  };

  return (
    <div className="bp-row bp-score">
      <p ref={line} tabIndex={-1} aria-live="polite">
        <b>{score.count(shown ? KEYS.length : found.length)}</b> {meaning()}
      </p>
      {!isOver && (
        <button type="button" className="bp-tog" onClick={giveUp}>
          {score.show}
        </button>
      )}
    </div>
  );
}

/**
 * A chart its key can highlight. The server draws it, with a `data-band` on
 * everything that has one; `data-picked` lists the picked bands, and
 * casestudy.css fades the rest.
 */
export function PickedChart({ name, children }: { name: HiddenKey; children: ReactNode }) {
  const picked = useHunt().picked[name];
  return (
    <div className="bp-plot" data-picked={picked.length ? picked.join(' ') : undefined}>
      {children}
    </div>
  );
}

type PickedCountriesProps = {
  name: HiddenKey;
  countries: readonly { country: string; coverage: number; band: number }[];
  className: string;
};

/** The highlighted countries in words, announced as they change. */
export function PickedCountries({ name, countries, className }: PickedCountriesProps) {
  const picked = useHunt().picked[name];
  return (
    <p className={className} aria-live="polite">
      {controlUse.key.picked(countries.filter(({ band }) => picked.includes(band)))}
    </p>
  );
}
