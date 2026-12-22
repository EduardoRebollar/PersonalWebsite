'use client';

import {
  Fragment,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  HOME,
  ORDER_RESULTS,
  PATCH_TILT_DEG,
  TWIN,
  WORDS,
  findOrder,
  type WordId,
} from '@/content/data/bilstm/demo';
import { StageControls } from './StageControls';
import { StageEngine, useStageMotion } from './useStageMotion';
import { headSay, type Mode } from './stagePaint';
import type { Side } from './yarn';

/* ---- Reduced motion, read without a hydration mismatch -------------------- */

const REDUCE = '(prefers-reduced-motion: reduce)';
const subscribeCalm = (fn: () => void) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener('change', fn);
  return () => mq.removeEventListener('change', fn);
};
const useCalm = () =>
  useSyncExternalStore(
    subscribeCalm,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );

/* ---- State ------------------------------------------------------------------ */

type StageState = {
  mode: Mode;
  /** Null until the reader presses something; then the stage follows them. */
  covered: WordId[] | null;
  order: readonly WordId[];
  /** Replay position, 0 to 7. */
  progress: number;
  playing: boolean;
  /** The opening has finished (it ends by covering "you"). */
  opened: boolean;
};

const INITIAL: StageState = {
  mode: 'cover',
  covered: null,
  order: HOME,
  progress: 7,
  playing: false,
  opened: false,
};

const YOU: WordId[] = [4];
const NONE: WordId[] = [];
const same = (a: readonly WordId[], b: readonly WordId[]) => a.join() === b.join();
/** "Shuffle" draws from the measured orders, skipping the original and TWIN. */
const MIXED = ORDER_RESULTS.slice(2);

/** Covered words as shown: "you" once the opening ends (or straight away without motion). */
const resolveCovered = (s: StageState, calm: boolean): WordId[] =>
  s.covered ?? (calm || s.opened ? YOU : NONE);

/* ---- Drawn pieces --------------------------------------------------------- */

/** A thread spool: wound yarn clipped to the bobbin, white flanges top and bottom. */
function Spool({ side }: { side: Side }) {
  const core = side === 'l' ? '#3f38b8' : '#a8430c';
  const yarnColor = side === 'l' ? '#8f99fb' : '#fd9d4d';
  return (
    <g data-spool={side}>
      {/* Inline fill: `.bl-threads path { fill: none }` would beat the attribute. */}
      <path d="M-27 -37C-37 -14 -37 14 -27 37H27C37 14 37 -14 27 -37Z" style={{ fill: core }} />
      <g clipPath="url(#bl-wound)">
        <g data-wind={side}>
          <path
            d="M-40 -60L40 -52M-40 -51L40 -43M-40 -42L40 -34M-40 -33L40 -25M-40 -24L40 -16M-40 -15L40 -7M-40 -6L40 2M-40 3L40 11M-40 12L40 20M-40 21L40 29M-40 30L40 38M-40 39L40 47M-40 48L40 56"
            stroke={yarnColor}
            strokeWidth="6.2"
          />
        </g>
      </g>
      <rect x="-42" y="-54" width="84" height="19" rx="6" fill="#f4f5fa" />
      <rect x="-42" y="-41" width="84" height="6" rx="3" fill="#b4b5c4" />
      <rect x="-42" y="35" width="84" height="19" rx="6" fill="#f4f5fa" />
      <rect x="-42" y="48" width="84" height="6" rx="3" fill="#b4b5c4" />
    </g>
  );
}

/** A replay needle (shown only while watching it read). */
function Head({ id }: { id: 'a' | 'b' }) {
  return (
    <g data-head={id} opacity="0">
      <path d="M-34 0L20 -4.4C29 -4.4 33 -2 33 0S29 4.4 20 4.4Z" style={{ fill: '#f4f5fa' }} />
      <path d="M16 0H27" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

/** The small needle that rides down each edge thread (sticky). */
function EdgeNeedle() {
  return (
    <svg viewBox="0 0 14 74" aria-hidden="true" focusable="false">
      <path
        d="M7 74L3.4 16C2.6 5 4 0 7 0S11.4 5 10.6 16Z"
        fill="#f4f5fa"
        stroke="#000"
        strokeWidth="2"
      />
      <path d="M7 6V15" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/* ---- Stage ------------------------------------------------------------------ */

/**
 * The stage: seven words stacked in the middle, an FFNN spool on the left
 * edge and a BiLSTM spool on the right, and two threads per word, one to each
 * spool. The thicker a thread, the more that word's reading changed. Under it,
 * the edge threads run down the page past the controls and whatever sections
 * are passed as `children` (they're server-rendered, then threaded through).
 *
 * State lives here (one parent for the stage and its controls); the motion
 * engine draws everything in between.
 */
export function Stage({ children }: { children?: ReactNode }) {
  const calm = useCalm();
  const [s, setS] = useState<StageState>(INITIAL);
  const [engine] = useState(() => new StageEngine());
  const stageRef = useRef<HTMLDivElement | null>(null);
  const blockRef = useRef<HTMLDivElement | null>(null);

  // Only these three decide the covered words; keeping the memo narrow means
  // unrelated changes (the replay slider) never re-aim the stage.
  const covered = useMemo(
    () => s.covered ?? (calm || s.opened ? YOU : NONE),
    [s.covered, s.opened, calm],
  );
  const score = findOrder(s.order).score;

  useStageMotion(
    engine,
    { stage: stageRef, block: blockRef },
    { mode: s.mode, covered, order: s.order },
    { progress: s.progress, playing: s.playing },
    {
      opened: () => setS((q) => ({ ...q, opened: true })),
      played: () => setS((q) => ({ ...q, playing: false, progress: 7 })),
    },
  );

  /** Any press stops a running replay. */
  const stop = () => engine.stopPlay();

  const toggle = (b: WordId) => {
    stop();
    setS((q) => {
      const cur = resolveCovered(q, calm);
      return {
        ...q,
        mode: 'cover',
        playing: false,
        progress: 7,
        order: HOME,
        covered: cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b],
      };
    });
  };

  const pickMode = (m: Mode) => {
    stop();
    if (m === 'cover') {
      // Keep the current patches, or cover "you" if there are none.
      setS((q) => {
        const cur = resolveCovered(q, calm);
        return { ...q, mode: 'cover', playing: false, progress: 7, order: HOME, covered: cur.length ? cur : YOU };
      });
    } else if (m === 'order') {
      setS((q) => ({ ...q, mode: 'order', playing: false, progress: 7, covered: NONE }));
    } else {
      setS((q) => ({ ...q, mode: 'replay', covered: NONE, playing: !calm, progress: calm ? 7 : 0 }));
      engine.play();
    }
  };

  const play = () => {
    setS((q) => ({ ...q, playing: !calm, progress: calm ? 7 : 0 }));
    engine.play();
  };

  const drag = (p: number) => {
    stop();
    setS((q) => ({ ...q, playing: false, progress: p }));
  };

  const clear = () => {
    stop();
    setS((q) => ({ ...q, playing: false, covered: NONE }));
  };

  const twin = () => setS((q) => ({ ...q, order: same(q.order, TWIN) ? HOME : TWIN }));

  const shuffle = () =>
    setS((q) => {
      let next = q.order;
      while (same(next, q.order)) {
        next = MIXED[Math.floor(Math.random() * MIXED.length)]!.order;
      }
      return { ...q, order: next };
    });

  const n = covered.length;
  const sayAll =
    s.mode === 'order'
      ? `FFNN toxic score 45 out of 100. BiLSTM toxic score ${Math.round(score * 100)} out of 100.`
      : s.mode === 'cover'
        ? n
          ? `FFNN: ${n} of 7 words read differently. BiLSTM: 7 of 7.`
          : 'No patches.'
        : s.playing
          ? ''
          : `BiLSTM: ${headSay(s.progress)}.`;

  return (
    <div className="bl-stage-block" ref={blockRef}>
      <section className="bl-stage-sec" aria-label="One sentence, two readers">
        <div className="bl-edge bl-edge--l bl-edge--stage" data-edge aria-hidden="true" />
        <div className="bl-edge bl-edge--r bl-edge--stage" data-edge aria-hidden="true" />
        <div className="bl-stage" ref={stageRef}>
          <svg className="bl-threads" data-threads aria-hidden="true" focusable="false">
            {HOME.map((b) => (
              <Fragment key={b}>
                <path data-l={b} />
                <path data-lt={b} />
                <path data-r={b} />
                <path data-rt={b} />
              </Fragment>
            ))}
            <Spool side="l" />
            <Spool side="r" />
            {HOME.map((b) => (
              <Fragment key={b}>
                <circle data-sl={b} r="7.5" fill="#fff" stroke="#000" strokeWidth="3.5" opacity="0" />
                <circle data-sr={b} r="7.5" fill="#fff" stroke="#000" strokeWidth="3.5" opacity="0" />
              </Fragment>
            ))}
            <Head id="a" />
            <Head id="b" />
          </svg>
          <div className="bl-col" data-col>
            {HOME.map((b) => {
              const on = covered.includes(b);
              return (
                <div
                  key={b}
                  className="bl-row"
                  data-row={b}
                  // Home row, so words sit right before the first measured paint
                  // (and without JS). The engine owns this transform afterwards;
                  // the value never changes, so React never rewrites it.
                  style={{ transform: `translate3d(0,${b * 100}%,0)` }}
                >
                  <button
                    type="button"
                    className="bl-word"
                    aria-pressed={on}
                    aria-label={`${on ? 'Remove the patch over' : 'Cover'} ${WORDS[b]}`}
                    style={{ '--r': `${PATCH_TILT_DEG[b]}deg` } as CSSProperties}
                    onClick={() => toggle(b)}
                  >
                    <span className="bl-sewn">{WORDS[b]}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="bl-run">
        <div className="bl-edge bl-edge--l" data-edge aria-hidden="true">
          <EdgeNeedle />
        </div>
        <div className="bl-edge bl-edge--r" data-edge aria-hidden="true">
          <EdgeNeedle />
        </div>
        <p className="bl-sr" aria-live="polite">
          {sayAll}
        </p>
        <StageControls
          mode={s.mode}
          patches={n}
          score={score}
          reordered={!same(s.order, HOME)}
          progress={s.progress}
          playing={s.playing}
          onMode={pickMode}
          onClear={clear}
          onTwin={twin}
          onShuffle={shuffle}
          onDrag={drag}
          onPlay={play}
        />
        {children}
      </div>
    </div>
  );
}
