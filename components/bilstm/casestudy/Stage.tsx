'use client';

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { HOME, PATCH_TILT_DEG, WORDS, type WordId } from '@/content/data/bilstm/demo';
import { StagePainter, restFrame } from './stagePaint';
import type { Side } from './yarn';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** A thread spool: wound yarn clipped to the bobbin, white flanges top and bottom. */
function Spool({ side }: { side: Side }) {
  const core = side === 'l' ? '#3f38b8' : '#a8430c';
  const yarnColor = side === 'l' ? '#8f99fb' : '#fd9d4d';
  return (
    <g data-spool={side}>
      <path d="M-27 -37C-37 -14 -37 14 -27 37H27C37 14 37 -14 27 -37Z" fill={core} />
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

/** A replay needle (hidden until "Watch it read"). */
function Head({ id }: { id: 'a' | 'b' }) {
  return (
    <g data-head={id} opacity="0">
      <path d="M-34 0L20 -4.4C29 -4.4 33 -2 33 0S29 4.4 20 4.4Z" fill="#f4f5fa" />
      <path d="M16 0H27" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

/**
 * The stage: seven words stacked in the middle, an FFNN spool on the left
 * edge and a BiLSTM spool on the right, and two threads per word, one to each
 * spool. The thicker a thread, the more that word's reading changed.
 *
 * Step 3: the stage at rest. Words, spools and threads are drawn from measured
 * sizes; pressing a word covers it instantly. Springs, reordering, replay and
 * the opening arrive in step 4.
 */
export function Stage() {
  const [covered, setCovered] = useState<WordId[]>([4]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const painterRef = useRef<StagePainter | null>(null);
  const coveredRef = useRef<WordId[]>(covered);

  // Mount: find the nodes, measure, and redraw on resize and once fonts load.
  useIsoLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const painter = StagePainter.collect(stage);
    if (!painter) return;
    painterRef.current = painter;
    const redraw = () => {
      if (painter.measure()) painter.paint(restFrame('cover', coveredRef.current, HOME));
    };
    redraw();
    const ro = new ResizeObserver(redraw);
    ro.observe(stage);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) redraw();
    });
    return () => {
      live = false;
      ro.disconnect();
      painterRef.current = null;
    };
  }, []);

  // A press: repaint at the new rest state.
  useIsoLayoutEffect(() => {
    coveredRef.current = covered;
    const painter = painterRef.current;
    if (painter?.measured) painter.paint(restFrame('cover', covered, HOME));
  }, [covered]);

  const toggle = (b: WordId) =>
    setCovered((c) => (c.includes(b) ? c.filter((x) => x !== b) : [...c, b]));

  return (
    <section className="bl-stage-sec" aria-label="One sentence, two readers">
      <div className="bl-edge bl-edge--l bl-edge--stage" aria-hidden="true" />
      <div className="bl-edge bl-edge--r bl-edge--stage" aria-hidden="true" />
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
                // (and without JS). The painter owns this transform afterwards;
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
  );
}
