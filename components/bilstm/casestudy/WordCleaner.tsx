'use client';

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { steps, tokensAt } from '@/content/data/bilstm/caseStudy';
import { Arrive } from './Arrive';
import { Pills, type PillOption } from './Pills';
import { Swap } from './Swap';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Step = 0 | 1 | 2 | 3;
const OPTIONS: readonly PillOption<Step>[] = steps.map((s, i) => ({ key: i as Step, label: s.label }));

/** Where each word sat before a step changed, for the slide. */
type Spot = { x: number; y: number; t: string | null };

/**
 * "What the models really see": the project's own description, run through
 * the same clean-up as every comment, one step at a time. Unknown words get a
 * white cotton patch (staggered 0.052 s); words past 75 are cut, turning solid
 * black with a dashed indigo edge. Starts on the last step, so the result
 * shows first. When punctuation goes or comes back, words slide to their new
 * places.
 */
export function WordCleaner() {
  const [step, setStep] = useState<Step>(3);
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const spots = useRef<Spot[] | null>(null);

  // Per-kind running counters give each patch its stagger and tilt, as in the design.
  const words = useMemo(() => {
    let unknown = 0;
    let cut = 0;
    return tokensAt(step).map((t) => {
      if (t.state === 'cut') return { ...t, b: 2, d: cut++, q: 1 };
      if (t.state === 'unknown') {
        const u = unknown++;
        return { ...t, b: 1, d: u, q: u % 3 };
      }
      return { ...t, b: 0, d: 0, q: 0 };
    });
  }, [step]);

  const pick = (next: Step) => {
    if (next === step) return;
    // Capitals and punctuation only change between the first step and the rest.
    const el = textRef.current;
    if (el && (next === 0) !== (step === 0)) {
      spots.current = Array.from(el.querySelectorAll<HTMLElement>('.bl-tok'), (e) => ({
        x: e.offsetLeft,
        y: e.offsetTop,
        t: e.textContent,
      }));
    }
    setStep(next);
  };

  // Words slide to their new places (or fade in if they changed lines).
  useIsoLayoutEffect(() => {
    const old = spots.current;
    spots.current = null;
    const el = textRef.current;
    if (!old || !el || prefersReducedMotion()) return;
    el.querySelectorAll<HTMLElement>('.bl-tok').forEach((e, i) => {
      const o = old[i];
      if (!o) return;
      const dx = o.x - e.offsetLeft;
      const dy = o.y - e.offsetTop;
      const fresh = o.t !== e.textContent;
      if (dy) {
        e.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 420,
          delay: 80 + i * 3,
          easing: 'ease-out',
          fill: 'backwards',
        });
      } else if (dx || fresh) {
        e.animate(
          [
            { transform: `translateX(${dx}px)`, opacity: fresh ? 0.15 : 1 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 480, delay: i * 3, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
        );
      }
    });
  }, [step]);

  const note = steps[step].note;

  return (
    <>
      <Pills
        options={OPTIONS}
        value={step}
        onChange={pick}
        label="Steps"
        ordered
        className="bl-steps"
        pillClassName="bl-pill--step"
      />
      <Arrive as="p" className="bl-toks">
        <span ref={textRef} className="bl-toks__inner">
          {words.map((w, i) => (
            <Fragment key={i}>
              <span
                className="bl-tok"
                data-b={w.b}
                style={w.b ? ({ '--d': w.d, '--q': w.q } as CSSProperties) : undefined}
              >
                {w.text}
              </span>{' '}
            </Fragment>
          ))}
        </span>
      </Arrive>
      <Swap watch={note} className="bl-toks__note" live="polite">
        {note}
      </Swap>
    </>
  );
}

/**
 * Comment lengths as a length of yarn, to scale up to the end of the strand:
 * scissors cut it at 75 words and the loose end drops away. Drawn once when it
 * arrives (strand 0.8 s, snip at 0.78 s, loose end drops at 1.28 s).
 */
export function YarnLength() {
  return (
    <Arrive
      className="bl-len bl-nums"
      role="img"
      aria-label="Comment lengths as a length of yarn. Half are under 35 words, the average is 65, everything after word 75 is cut off, 85% are under 111 words, and the longest is 1,403."
    >
      <span className="bl-len__kept" />
      <span className="bl-len__lost" />
      <span className="bl-len__tick bl-len__tick--half" style={{ '--t': 0.3 } as CSSProperties}>
        <strong>
          35<span className="bl-long"> words</span>
        </strong>
        <br />
        half<span className="bl-long"> are shorter</span>
      </span>
      <span className="bl-len__tick bl-len__tick--avg" style={{ '--t': 0.55 } as CSSProperties}>
        <strong>
          65<span className="bl-long"> words</span>
        </strong>
        <br />
        average
      </span>
      <span className="bl-len__tick bl-len__tick--cut" style={{ '--t': 0.8 } as CSSProperties}>
        <strong>
          75<span className="bl-long"> words</span>
        </strong>
        <br />
        cut
      </span>
      <span className="bl-len__tick bl-len__tick--p85" style={{ '--t': 1.5 } as CSSProperties}>
        <strong>
          111<span className="bl-long"> words</span>
        </strong>
        <br />
        85%<span className="bl-long"> are shorter</span>
      </span>
      <span className="bl-len__tick bl-len__tick--far" style={{ '--t': 1.6 } as CSSProperties}>
        <strong>
          1,403<span className="bl-long"> words</span>
        </strong>
        <br />
        the longest<span className="bl-long">, far off this page</span>
      </span>
      <svg className="bl-snip" viewBox="0 0 120 170" aria-hidden="true" focusable="false">
        <g className="bl-blade bl-blade--l">
          <path d="M58 80L53 10C52 2 58 2 60 10L68 82Z" fill="#f4f5fa" />
          <path d="M62 76L46 112" stroke="#6d6cf0" strokeWidth="13" strokeLinecap="round" />
          <ellipse
            cx="36"
            cy="136"
            rx="17"
            ry="22"
            fill="none"
            stroke="#6d6cf0"
            strokeWidth="11"
            transform="rotate(22 36 136)"
          />
        </g>
        <g className="bl-blade bl-blade--r">
          <path d="M62 80L67 10C68 2 62 2 60 10L52 82Z" fill="#c9cada" />
          <path d="M58 76L74 112" stroke="#fb923c" strokeWidth="13" strokeLinecap="round" />
          <ellipse
            cx="84"
            cy="136"
            rx="17"
            ry="22"
            fill="none"
            stroke="#fb923c"
            strokeWidth="11"
            transform="rotate(-22 84 136)"
          />
        </g>
        <circle cx="60" cy="78" r="5.5" fill="#25256f" />
      </svg>
    </Arrive>
  );
}
