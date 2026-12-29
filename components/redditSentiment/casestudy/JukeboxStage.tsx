'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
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
import { Answer } from './Answer';
import { prefersReducedMotion } from '@/lib/motion';
import { useSound } from './CaseStudyShell';
import { DanceFloor } from './DanceFloor';
import { Jukebox } from './Jukebox';
import { JukeboxEngine, useJukeboxMotion, type Phase } from './jukeboxEngine';
import { Reveal } from './Reveal';
import { Sleeve } from './Sleeve';
import { SpeakerPanel } from './SpeakerPanel';
import { TitleStrips } from './TitleStrips';
import { Turntable } from './Turntable';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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

/** The site's fixed nav, plus a little room. */
const NAV_CLEAR = 76;

/** Sound is on until the saved choice is read, after mount. */
const soundOnServer = () => true;

/* ---- State ------------------------------------------------------------------ */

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
};

const everyIndex = (view: View): number[] => records(view).map((_, i) => i);

/* ---- Stage ------------------------------------------------------------------ */

/**
 * The jukebox and everything it controls. Pick a record (from the rack or the
 * title strips), check the face, call it a hit or a flop, and play it to find
 * out. The Singles / LPs keys switch the whole machine, and the answer below it.
 *
 * State changes when someone presses something, or when a timed move lands
 * (a record swapped in, a verdict told). Everything in between, the arm, the
 * record, the sticker, the lights, the song, is played by a JukeboxEngine.
 * The Sound key reads and sets the page's sound choice (see sound.ts).
 *
 * `title` is the server-rendered heading block; it sits on the cabinet's body
 * above the keys.
 */
export function JukeboxStage({ title }: { title: ReactNode }) {
  const narrow = useNarrow();
  const [s, setS] = useState<JukeboxState>(INITIAL);
  const sound = useSound();
  const loud = useSyncExternalStore(sound.subscribe, sound.isOn, soundOnServer);
  const [engine] = useState(() => new JukeboxEngine(sound));
  const wrap = useRef<HTMLDivElement>(null);
  const mech = useRef<HTMLDivElement>(null);
  const speaker = useRef<HTMLCanvasElement>(null);
  const floor = useRef<HTMLCanvasElement>(null);
  useJukeboxMotion(engine, { wrap, speaker, floor }, { view: s.view, at: s.at, phase: s.phase });

  // Timed moves land after the press that started them, so presses read the
  // latest committed state rather than the render they were made in.
  const latest = useRef(s);
  useIsoLayoutEffect(() => {
    latest.current = s;
  });

  const list = records(s.view);
  const play = list[s.at] ?? list[0]!;
  const hit = isHit(play);
  const gloomy = isGloomy(s.view, s.at);
  const told = s.phase === 'told';
  const all = s.phase === 'all';
  const played = s.played[s.view];
  const name = companyName[play.ticker];

  /* ---- Presses ---- */

  const go = (view: View) => {
    if (view === latest.current.view || !engine.canSwitch()) return;
    engine.switchView();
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
  };

  /**
   * Under 1000px the title strips sit well below the record, so it would change
   * off screen: scroll back up to it first. Does nothing while it's in view.
   */
  const showRecord = () => {
    const box = mech.current?.getBoundingClientRect();
    const drawing = mech.current?.querySelector('svg')?.getBoundingClientRect();
    if (!narrow || !box || !drawing) return;
    if (drawing.top >= NAV_CLEAR - 12 && drawing.bottom <= window.innerHeight) return;
    window.scrollTo({
      top: window.scrollY + box.top - NAV_CLEAR,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  /** Load a record. Loading the one on the platter asks about it again. */
  const load = (i: number) => {
    const q = latest.current;
    const next = records(q.view)[i];
    if (!next || !engine.canPress()) return;
    showRecord();
    engine.stopRecord();
    if (i === q.at) {
      setS((x) => ({ ...x, phase: 'ask' }));
      engine.upright();
      return;
    }
    setS((x) => ({ ...x, phase: 'change' }));
    engine.change(q.at, i, () =>
      setS((x) => ({
        ...x,
        at: i,
        phase: 'ask',
        stock: isSingle(next) ? weeklyTickers.indexOf(next.ticker) : x.stock,
      })),
    );
  };

  // The hit and flop keys go away once pressed, and so does the coin: their
  // phase ends. Focus that was on one moves to the next key to appear there,
  // so keyboard and screen reader users keep their place.
  const keys = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const holdFocus = () => {
    refocus.current = keys.current?.contains(document.activeElement) ?? false;
  };
  useEffect(() => {
    if (!refocus.current) return;
    const next = keys.current?.querySelector('button');
    if (!next) return; // Still playing or loading: no key yet.
    refocus.current = false;
    const at = document.activeElement;
    if (!at || at === document.body || keys.current?.contains(at)) next.focus();
  }, [s.phase]);

  const call = (guess: boolean) => {
    const { view, at, phase } = latest.current;
    const rec = records(view)[at];
    if (!rec || phase !== 'ask' || !engine.canPress()) return;
    holdFocus();
    const up = isHit(rec);
    setS((x) => ({ ...x, phase: 'play' }));
    engine.play(view, up, () =>
      setS((x) => ({
        ...x,
        phase: 'told',
        called: x.called + 1,
        right: x.right + (up === guess ? 1 : 0),
        // Picking the opposite of Reddit: gloomier records called hits, happier ones flops.
        opposite: x.opposite + (isGloomy(view, at) === up ? 1 : 0),
        played: { ...x.played, [view]: new Set(x.played[view]).add(at) },
      })),
    );
  };

  /** The coin: a random record not yet played in this view (any other, once all are). */
  const coin = () =>
    engine.coin(() => {
      holdFocus();
      const q = latest.current;
      const others = everyIndex(q.view).filter((i) => i !== q.at);
      const fresh = others.filter((i) => !q.played[q.view].has(i));
      const pool = fresh.length ? fresh : others;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick !== undefined) load(pick);
    });

  /** Play every record in this view, one by one, or clear the rack once they all have. */
  const playAll = () => {
    const { view, phase } = latest.current;
    if (phase === 'all') {
      setS((x) => ({ ...x, phase: 'ask', played: { ...x.played, [x.view]: new Set<number>() } }));
      return;
    }
    if (engine.canPress()) showRecord();
    engine.sweep(
      view,
      records(view).map((r) => r.vsPeers),
      (j) => setS((x) => ({ ...x, played: { ...x.played, [view]: new Set(x.played[view]).add(j) } })),
      () => setS((x) => ({ ...x, phase: 'all', played: { ...x.played, [view]: new Set(everyIndex(view)) } })),
    );
  };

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

  return (
    <>
      <div className="rs-wrap" ref={wrap}>
        <Jukebox glow={s.phase === 'play' ? 'playing' : told && hit ? 'party' : undefined}>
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

          <Reveal as="ol" soft className="rs-how">
            {howTo[s.view].map((step, k) => (
              <li key={step.title} aria-current={k === litStep ? 'step' : undefined}>
                <b>{k + 1}</b>
                <span>
                  <strong>{step.title}</strong>
                  {step.text}
                </span>
              </li>
            ))}
          </Reveal>

          <div className="rs-mech" ref={mech}>
            <Turntable
              view={s.view}
              at={s.at}
              played={played}
              narrow={narrow}
              gold={told && hit}
              onPick={load}
            />
            <Reveal soft className="rs-rackcap rs-dim">
              {machine.rackCaption(s.view)}
            </Reveal>
            <div className="rs-show">
              <Reveal as="div" soft className="rs-said" aria-live="polite">
                <p className="rs-code">{recordTitle(play)}</p>
                <p className="rs-now" data-say>
                  {headline}
                </p>
              </Reveal>
              <Sleeve name={name} mood={play.mood} gloomy={gloomy} sticker={told ? (hit ? 'hit' : 'flop') : undefined} />
              <Reveal soft wait={1} className="rs-wide rs-detail">
                {detail}
              </Reveal>
              <div ref={keys} className="rs-wide rs-buttons">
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
                    <svg className="rs-coin" data-coin width="28" height="28" viewBox="-15 -15 30 30" aria-hidden="true" focusable="false">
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
              <Reveal soft className="rs-tally rs-n">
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
              </Reveal>
              <div className="rs-row">
                <button type="button" className="rs-key" onClick={playAll}>
                  {all ? machine.clear : machine.playAll[s.view]}
                </button>
                <button
                  type="button"
                  className="rs-key"
                  aria-pressed={loud}
                  onClick={() => sound.set(!sound.isOn())}
                >
                  {loud ? machine.soundOn : machine.soundOff}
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
            <SpeakerPanel ref={speaker} />
          </div>
        </Jukebox>
      </div>
      <DanceFloor ref={floor} />
      <Answer view={s.view} />
    </>
  );
}
