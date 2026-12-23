'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  askText,
  companyName,
  hero,
  howTo,
  isGloomy,
  isHit,
  isSingle,
  machine,
  recordTitle,
  records,
  verdict,
  weeklyTickers,
  type View,
} from '@/content/data/redditSentiment/caseStudy';
import { DanceFloor } from './DanceFloor';
import { Jukebox } from './Jukebox';
import { Sleeve } from './Sleeve';
import { SpeakerPanel } from './SpeakerPanel';
import { TitleStrips } from './TitleStrips';
import { ARM_REST, Turntable } from './Turntable';

/* ---- Narrow layout, read without a hydration mismatch ---------------------- */

/** Same breakpoint as the CSS that moves the text panel under the record. */
const NARROW = '(max-width: 999px)';
const subscribeNarrow = (fn: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener('change', fn);
  return () => mq.removeEventListener('change', fn);
};
const useNarrow = () =>
  useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );

/* ---- State ------------------------------------------------------------------ */

/**
 * ask: waiting for a guess. change: a record is being swapped. play: the song
 * runs. told: the verdict is in. all: every record in this view has played.
 */
type Phase = 'ask' | 'change' | 'play' | 'told' | 'all';

type JukeboxState = {
  view: View;
  /** The record on the platter, as its place in the sorted list. */
  at: number;
  /** The row of singles on show, 0 to 4 (A to E). */
  stock: number;
  phase: Phase;
  played: Readonly<Record<View, ReadonlySet<number>>>;
  /** Calls made, calls right, and how often "the opposite of Reddit" was right. */
  called: number;
  right: number;
  opposite: number;
  sound: boolean;
};

/** Tesla's B9 for singles, Eli Lilly for LPs. */
const START_AT: Record<View, number> = { week: 10, quarter: 21 };

const INITIAL: JukeboxState = {
  view: 'week',
  at: START_AT.week,
  stock: 1,
  phase: 'ask',
  played: { week: new Set(), quarter: new Set() },
  called: 0,
  right: 0,
  opposite: 0,
  sound: true,
};

const everyIndex = (view: View): number[] => records(view).map((_, i) => i);

/** Arm angles: resting, playing, and creeping in on a hit. */
const ARM = { rest: ARM_REST, play: 110, hit: 125 } as const;

/* ---- Stage ------------------------------------------------------------------ */

/**
 * The jukebox and everything it controls. Pick a record (from the rack or the
 * title strips), check the face, call it a hit or a flop, and play it to find
 * out. The Singles / LPs keys switch the whole machine.
 *
 * `title` is the server-rendered heading block; it sits on the cabinet's body
 * above the keys.
 */
export function JukeboxStage({ title }: { title: ReactNode }) {
  const narrow = useNarrow();
  const [s, setS] = useState<JukeboxState>(INITIAL);

  const list = records(s.view);
  const play = list[s.at] ?? list[0]!;
  const hit = isHit(play);
  const gloomy = isGloomy(s.view, s.at);
  const told = s.phase === 'told';
  const all = s.phase === 'all';
  const played = s.played[s.view];
  const name = companyName[play.ticker];

  /* ---- Presses ---- */

  const go = (view: View) =>
    setS((q) =>
      view === q.view
        ? q
        : {
            ...q,
            view,
            at: START_AT[view],
            phase: q.played[view].size === records(view).length ? 'all' : 'ask',
          },
    );

  /** Load a record. Loading the one on the platter asks about it again. */
  const load = (i: number) =>
    setS((q) => {
      if (i === q.at) return { ...q, phase: 'ask' };
      const next = records(q.view)[i];
      if (!next) return q;
      return {
        ...q,
        at: i,
        phase: 'ask',
        stock: isSingle(next) ? weeklyTickers.indexOf(next.ticker) : q.stock,
      };
    });

  const call = (guess: boolean) =>
    setS((q) => {
      if (q.phase !== 'ask') return q;
      const rec = records(q.view)[q.at];
      if (!rec) return q;
      const up = isHit(rec);
      return {
        ...q,
        phase: 'told',
        called: q.called + 1,
        right: q.right + (up === guess ? 1 : 0),
        // Picking the opposite of Reddit: gloomier records called hits, happier ones flops.
        opposite: q.opposite + (isGloomy(q.view, q.at) === up ? 1 : 0),
        played: { ...q.played, [q.view]: new Set(q.played[q.view]).add(q.at) },
      };
    });

  /** The coin: a random record not yet played in this view (any other, once all are). */
  const coin = () => {
    const others = everyIndex(s.view).filter((i) => i !== s.at);
    const fresh = others.filter((i) => !played.has(i));
    const pool = fresh.length ? fresh : others;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick !== undefined) load(pick);
  };

  /** Play every record in this view, or clear the rack once they all have. */
  const playAll = () =>
    setS((q) =>
      q.phase === 'all'
        ? { ...q, phase: 'ask', played: { ...q.played, [q.view]: new Set<number>() } }
        : { ...q, phase: 'all', played: { ...q.played, [q.view]: new Set(everyIndex(q.view)) } },
    );

  /* ---- Words ---- */

  const headline = all
    ? machine.allPlayed[s.view].headline
    : told
      ? hit
        ? machine.hit
        : machine.flop
      : s.phase === 'play'
        ? machine.playing
        : gloomy
          ? machine.gloomy
          : machine.happy;
  const detail = all
    ? machine.allPlayed[s.view].text
    : told
      ? verdict(play)
      : s.phase === 'play'
        ? machine.playingText
        : askText(s.view, s.at);
  /** Step 3 (call it) is lit while a guess is wanted or the song plays; otherwise step 1. */
  const litStep = s.phase === 'ask' || s.phase === 'play' ? 2 : 0;
  const armAngle = told && hit ? ARM.hit : s.phase === 'play' ? ARM.play : ARM.rest;

  return (
    <>
      <div className="rs-wrap">
        <Jukebox>
          <div className="rs-top">
            {title}
            <div className="rs-row rs-views" role="group" aria-label={machine.viewsLabel}>
              <button type="button" className="rs-key" aria-pressed={s.view === 'week'} onClick={() => go('week')}>
                {hero.views.week}
              </button>
              <button
                type="button"
                className="rs-key"
                aria-pressed={s.view === 'quarter'}
                onClick={() => go('quarter')}
              >
                {hero.views.quarter}
              </button>
            </div>
          </div>

          <ol className="rs-how">
            {howTo[s.view].map((step, k) => (
              <li key={step.title} aria-current={k === litStep ? 'step' : undefined}>
                <b>{k + 1}</b>
                <span>
                  <strong>{step.title}</strong>
                  {step.text}
                </span>
              </li>
            ))}
          </ol>

          <div className="rs-mech">
            <Turntable
              view={s.view}
              at={s.at}
              played={played}
              narrow={narrow}
              gold={told && hit}
              armAngle={armAngle}
              onPick={load}
            />
            <p className="rs-rackcap rs-dim">{machine.rackCaption(s.view)}</p>
            <div className="rs-show">
              <div className="rs-said" aria-live="polite">
                <p className="rs-code">{recordTitle(play)}</p>
                <p className="rs-now">{headline}</p>
              </div>
              <Sleeve name={name} mood={play.mood} gloomy={gloomy} sticker={told ? (hit ? 'hit' : 'flop') : undefined} />
              <p className="rs-wide rs-detail">{detail}</p>
              <div className="rs-wide rs-buttons">
                {s.phase === 'ask' ? (
                  <div className="rs-row">
                    <button type="button" className="rs-key rs-key--hit" onClick={() => call(true)}>
                      {machine.sayHit}
                    </button>
                    <button type="button" className="rs-key rs-key--flop" onClick={() => call(false)}>
                      {machine.sayFlop}
                    </button>
                  </div>
                ) : null}
                {told ? (
                  <button type="button" className="rs-key" onClick={coin}>
                    <svg className="rs-coin" width="28" height="28" viewBox="-15 -15 30 30" aria-hidden="true" focusable="false">
                      <circle r="13" fill="#ffc445" stroke="#000" strokeWidth="2.5" />
                      <path d="M0 -7L7 1H3V7H-3V1H-7Z" fill="#000" />
                    </svg>
                    {machine.next}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rs-pan">
            <div className="rs-row rs-pan-top">
              <p className="rs-tally rs-n">
                {s.called ? (
                  <>
                    <span>
                      {machine.score.you}{' '}
                      <b>
                        {s.right} of {s.called}
                      </b>
                    </span>
                    <span>
                      {machine.score.opposite}{' '}
                      <b>
                        {s.opposite} of {s.called}
                      </b>
                    </span>
                  </>
                ) : (
                  <span>{machine.prompt}</span>
                )}
              </p>
              <div className="rs-row">
                <button type="button" className="rs-key" onClick={playAll}>
                  {all ? machine.clear : machine.playAll[s.view]}
                </button>
                <button
                  type="button"
                  className="rs-key"
                  aria-pressed={s.sound}
                  onClick={() => setS((q) => ({ ...q, sound: !q.sound }))}
                >
                  {s.sound ? machine.soundOn : machine.soundOff}
                </button>
              </div>
            </div>
            <TitleStrips
              view={s.view}
              at={s.at}
              stock={s.stock}
              played={played}
              onStock={(stock) => setS((q) => ({ ...q, stock }))}
              onPick={load}
            />
            <SpeakerPanel />
          </div>
        </Jukebox>
      </div>
      <DanceFloor />
    </>
  );
}
