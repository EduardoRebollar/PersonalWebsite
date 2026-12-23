'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flipSide } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { DropWords } from './DropWords';
import { MarkedText } from './MarkedText';
import { Reveal } from './Reveal';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Side = 0 | 1;

/** Label colors: Side A pink, Side B blue. */
const LABEL = ['#ff7d94', '#7da3ff'] as const;
/** Groove rings from the label out; every fourth one is heavier. */
const GROOVES = [80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168] as const;

/** One face of the record: grooves, two slivers of light and the label. */
function Face({ side }: { side: Side }) {
  const [name, line1, line2] = flipSide.sides[side].label;
  return (
    <svg viewBox="-200 -200 400 400" aria-hidden="true">
      <circle r="196" fill="#121217" stroke="#77778a" strokeWidth="2" />
      <g fill="none" stroke="#4b4b57">
        {GROOVES.map((r, i) => (
          <circle key={r} r={r} strokeWidth={i % 4 === 0 ? 3 : 1.6} />
        ))}
        <circle r="183" strokeWidth="1.6" />
      </g>
      <path d="M0 0L-52 -187A194 194 0 0 1 28 -192Z M0 0L52 187A194 194 0 0 1 -28 192Z" fill="#fff" opacity=".13" />
      <circle r="74" fill={LABEL[side]} />
      <text className="rs-script" y="-20" textAnchor="middle" fontSize="40" fill="#000">
        {name}
      </text>
      <text y="38" textAnchor="middle" fontSize="16" fontWeight="600" fill="#000">
        {line1}
      </text>
      <text y="57" textAnchor="middle" fontSize="16" fontWeight="600" fill="#000">
        {line2}
      </text>
      <circle r="9" fill="#000" />
    </svg>
  );
}

/**
 * Section 8, "On the flip side": a record with a question on each side.
 * Side A asks whether mood leads price, Side B whether price leads mood.
 * The record turns over in 3D (a 1 s CSS transition), and pressing it does
 * the same as the key. The question drops in word by word and the answer
 * fades in when they arrive; on a turn they rise 12 px and fade in. `heading` is the server-rendered neon heading.
 */
export function FlipSide({ heading }: { heading: ReactNode }) {
  const [side, setSide] = useState<Side>(0);
  const textRef = useRef<HTMLDivElement>(null);
  const s = flipSide.sides[side];
  const flip = () => setSide((x) => (x ? 0 : 1));

  const was = useRef(side);
  useIsoLayoutEffect(() => {
    if (was.current === side) return;
    was.current = side;
    if (prefersReducedMotion()) return;
    textRef.current?.animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
  }, [side]);

  return (
    <div className="rs-flipper">
      <div className="rs-flip-text">
        {heading}
        <div ref={textRef} className="rs-side" aria-live="polite">
          <DropWords className="rs-h3" text={s.question} at={0.35} />
          <Reveal className="rs-dim" wait={5}>
            <MarkedText text={s.text} />
          </Reveal>
        </div>
        <button type="button" className="rs-key" onClick={flip}>
          {s.button}
        </button>
      </div>
      {/* The record does what the key does, for a mouse or a finger. It's out of
          the Tab order: on screen it comes before the words, in the page after
          them, so Tab would jump back up to it, mostly off screen on phones. */}
      <button type="button" className="rs-turn" onClick={flip} aria-label={s.button} tabIndex={-1}>
        <span style={{ transform: `rotateY(${side * 180}deg)` }}>
          <Face side={0} />
          <Face side={1} />
        </span>
      </button>
    </div>
  );
}
