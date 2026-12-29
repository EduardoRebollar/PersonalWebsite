'use client';

import { useRef, useState } from 'react';
import { affordance, bandName } from '@/content/data/interactivity/caseStudy';
import { bandOf, colorBands, scatterPlot } from '@/content/data/interactivity/studyCharts';
import { cn } from '@/lib/cn';
import { ByPointer } from './ByPointer';
import { useLayout } from './useLayout';
import { Wall } from './Wall';

/** Where the wall between the two keys stands when the page opens, in percent from the left. */
const WALL_AT = 42.9;

/** The scatter plot's countries, band by band. */
const countriesIn = colorBands.map((_, band) =>
  scatterPlot.filter(({ in2024 }) => bandOf(in2024) === band).map(({ country }) => country),
);

/** Dots stand on each other in columns, one column over each band. */
const DOTS = { height: 142, r: 10, bottom: 128, apart: 26 } as const;
const columnAt = (band: number): string => `${(((band + 0.5) / colorBands.length) * 100).toFixed(3)}%`;

type KeyVersionProps = {
  version: 'study' | 'marked';
  picked: number | null;
  /** Whether the keyboard stops at its buttons. */
  isStop: boolean;
  onPick: (band: number) => void;
};

/**
 * One color key under its dots. Both versions work, but only the marked one
 * looks like it does.
 */
function KeyVersion({ version, picked, isStop, onPick }: KeyVersionProps) {
  const { lead, text, label, note } = affordance[version];
  return (
    <div className={`bp-version bp-version--${version}`}>
      <p className="bp-version-top">
        <b>{lead}</b> {text}
      </p>
      <svg className="bp-version-dots" height={DOTS.height} aria-hidden="true">
        {countriesIn.map((countries, band) =>
          countries.map((country, i) => (
            <circle
              key={country}
              className={cn(picked !== null && picked !== band && 'bp-faded')}
              cx={columnAt(band)}
              cy={DOTS.bottom - i * DOTS.apart}
              r={DOTS.r}
              fill={colorBands[band]?.color}
            />
          )),
        )}
      </svg>
      <div className="bp-bands" role="group" aria-label={label}>
        {colorBands.map(({ from, color }, band) => (
          <button
            key={from}
            type="button"
            tabIndex={isStop ? undefined : -1}
            aria-label={bandName(band)}
            aria-pressed={picked === band}
            onClick={() => onPick(band)}
          >
            <i style={{ background: color }} />
            {from}
          </button>
        ))}
      </div>
      <p className="bp-version-note">{typeof note === 'string' ? note : <ByPointer {...note} />}</p>
    </div>
  );
}

/**
 * The scatter plot's color key twice, as it was in the study and marked as
 * clickable. They lie on top of each other with a wall between, and do the same
 * thing, so the keyboard stops at one of them. On a phone they stand one over
 * the other, without the wall, and the keyboard stops at both.
 */
export function KeyComparison() {
  const box = useRef<HTMLDivElement>(null);
  const isStacked = useLayout(box) === 'narrow';
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (band: number) => setPicked((now) => (now === band ? null : band));
  return (
    <div ref={box} className="bp-keys">
      <Wall
        at={WALL_AT}
        label={affordance.wallLabel}
        stay
        className="bp-wall--keys"
        static={<KeyVersion version="study" picked={picked} isStop={isStacked} onPick={pick} />}
        interactive={<KeyVersion version="marked" picked={picked} isStop onPick={pick} />}
      />
      <p className="bp-fine" aria-live="polite">
        {picked === null ? affordance.unpicked : affordance.picked(picked, countriesIn[picked] ?? [])}
      </p>
    </div>
  );
}
