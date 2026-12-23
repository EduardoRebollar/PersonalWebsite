'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import {
  averages,
  chanceAt,
  dotText,
  noise,
  records,
  type Mix,
  type View,
} from '@/content/data/redditSentiment/caseStudy';
import { useSound } from './CaseStudyShell';
import { chanceAngle } from './chartMath';
import { Gauge, type GaugeFace } from './Gauge';
import { Knob } from './Knob';
import { Reveal } from './Reveal';
import { ScatterPlot, lineCouldBeFlat } from './ScatterPlot';

const VIEWS: readonly View[] = ['week', 'quarter'];
/** Where each view starts: Tesla's B9 for singles, Eli Lilly for LPs. */
const FIRST_DOT: Record<View, number> = { week: 10, quarter: 21 };
/** We trust anything under 5%. */
const TRUSTED = 5;

const percent = (v: number): string => `${v.toFixed(1)}%`;

/** The luck meter: 0 to 20%, amber up to 5%, red past it. */
const LUCK: GaugeFace = {
  id: 'luck',
  name: noise.luck.meter,
  bands: [
    { from: -56, to: -28, color: '#f0a000' },
    { from: -28, to: 56, color: '#e0103a' },
  ],
  scale: ['0', '5', '10', '15', '20'],
  low: { label: noise.luck.trust, color: '#ffc445' },
  high: { label: noise.luck.dont, color: '#ff3b5c' },
  rest: chanceAngle(0),
  reading: (a) => percent(Math.max(0, ((a + 56) / 112) * 20)),
};

/**
 * Section 5, "Turn down the background noise": the chart board and the luck
 * panel. Owns which records are charted (separate from the jukebox's view),
 * the knob and the picked record. The view keys and the knob play a short
 * tune under static: the less noise left in the numbers, the quieter the
 * static. `intro` is the server-rendered heading, question and text.
 */
export function NoiseBoard({ intro }: { intro: ReactNode }) {
  const [view, setView] = useState<View>('week');
  const [mix, setMix] = useState<Mix>(0);
  const [dot, setDot] = useState(FIRST_DOT.week);
  const sound = useSound();

  const plays = records(view);
  const play = plays[dot] ?? plays[0]!;
  const luck = chanceAt(view, mix);
  const trusted = luck < TRUSTED;

  const show = (next: View) => {
    if (next === view) return;
    sound.tuneIn(mix, next === 'quarter');
    setView(next);
    setDot(FIRST_DOT[next]);
  };

  const turn = (next: Mix) => {
    sound.tuneIn(next, view === 'quarter');
    setMix(next);
  };

  return (
    <>
      <header className="rs-head">
        {intro}
        {/* After the intro's text (wait 5 in RedditCaseStudy). */}
        <Reveal as="div" wait={6}>
          <div className="rs-row rs-noise-views" role="group" aria-label={noise.viewsLabel}>
            {VIEWS.map((v) => (
              <button key={v} type="button" className="rs-key" aria-pressed={view === v} onClick={() => show(v)}>
                {noise.views[v]}
              </button>
            ))}
          </div>
        </Reveal>
      </header>

      <div className="rs-desk rs-desk--even">
        <div className="rs-board">
          <Reveal as="div" soft>
            <p className="rs-reads" aria-live="polite">
              {noise.reads[view]}
            </p>
            <p className="rs-dim rs-band">
              {noise.band}
              {lineCouldBeFlat(view, mix) ? noise.bandFits : noise.bandMisses}
            </p>
          </Reveal>
          <ScatterPlot view={view} mix={mix} dot={dot} onDot={setDot} />
          <Reveal soft className="rs-says rs-n">
            {dotText(view, play, mix)}
          </Reveal>
          <Reveal as="dl" soft wait={1} className="rs-pair rs-n">
            {averages(view, mix).map((a) => (
              <div key={a.label}>
                <dt>{a.label}</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </Reveal>
        </div>

        <div className="rs-panel">
          <Reveal as="div" soft className="rs-luck-head">
            <h3 className="rs-h3">{noise.luck.heading}</h3>
            <p className="rs-dim">{noise.luck.text}</p>
          </Reveal>
          <Gauge
            face={LUCK}
            angle={chanceAngle(luck)}
            value={percent(luck)}
            lit={trusted ? 'low' : 'high'}
            numClassName={cn('rs-neon', trusted && 'rs-neon--gold')}
          >
            <Reveal soft wait={2} aria-live="polite">
              <span className="rs-sr">{percent(luck)}. </span>
              {view === 'week' ? noise.luck.week[mix] : noise.luck.quarter}
            </Reveal>
          </Gauge>
          <Knob mix={mix} labels={noise.knob[view]} onMix={turn} onPress={() => sound.wake()} />
        </div>
      </div>
    </>
  );
}
