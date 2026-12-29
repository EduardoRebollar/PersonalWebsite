'use client';

import { useState } from 'react';
import { affordance, bandName } from '@/content/data/interactivity/caseStudy';
import { bandOf, colorBands, scatterPlot } from '@/content/data/interactivity/studyCharts';
import { cn } from '@/lib/cn';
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
  onPick: (band: number) => void;
};

/**
 * One color key under its dots. Both versions work, but only the marked one
 * looks like it does. They lie on top of each other and do the same thing, so
 * the keyboard stops at one of them.
 */
function KeyVersion({ version, picked, onPick }: KeyVersionProps) {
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
            tabIndex={version === 'marked' ? undefined : -1}
            aria-label={bandName(band)}
            aria-pressed={picked === band}
            onClick={() => onPick(band)}
          >
            <i style={{ background: color }} />
            {from}
          </button>
        ))}
      </div>
      <p className="bp-version-note">{note}</p>
    </div>
  );
}

/** The scatter plot's color key twice, with a wall between: as it was in the study, and marked as clickable. */
export function KeyComparison() {
  const [picked, setPicked] = useState<number | null>(null);
  const pick = (band: number) => setPicked((now) => (now === band ? null : band));
  return (
    <div>
      <Wall
        at={WALL_AT}
        label={affordance.wallLabel}
        stay
        className="bp-wall--keys"
        static={<KeyVersion version="study" picked={picked} onPick={pick} />}
        interactive={<KeyVersion version="marked" picked={picked} onPick={pick} />}
      />
      <p className="bp-fine" aria-live="polite">
        {picked === null ? affordance.unpicked : affordance.picked(picked, countriesIn[picked] ?? [])}
      </p>
    </div>
  );
}
