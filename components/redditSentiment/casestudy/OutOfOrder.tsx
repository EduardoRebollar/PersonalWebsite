'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { limits } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';

/** Each tag hangs a little crooked, in turn. */
const TILT = [-1.6, 1.4, -0.8, 1.9] as const;
/** Tags swing in from 24° and settle: 2 s each, 0.13 s apart. */
const FROM_DEG = 24;
const SWING_S = 2;
const STAGGER_S = 0.13;

/**
 * A tag part-way through its swing: rotation r + (24 − r)·e^(−4p)·cos(15p),
 * on linear time, so it overshoots its tilt and settles like a weight on a
 * string. It shows within the first eighth.
 */
function swing(tag: HTMLElement, tilt: number, p: number): void {
  tag.style.opacity = p >= 1 ? '' : String(Math.min(1, p * 8));
  tag.style.transform =
    p >= 1 ? '' : `rotate(${(tilt + (FROM_DEG - tilt) * Math.exp(-4 * p) * Math.cos(15 * p)).toFixed(2)}deg)`;
}

/**
 * Section 9, "Out of order": what the project can't tell you, on four tags
 * hanging from strings, gold and pink in turn. They swing in one after
 * another when they reach the draw line. The swung-out state applies only
 * under `.rs-cs.anim-ok` (see `.rs-notes:not(.in)` in casestudy.css).
 */
export function OutOfOrder() {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {});
    const stop = playOnce(el, 'draw', () => {
      const tags = Array.from(el.querySelectorAll<HTMLElement>('.rs-note'));
      // Hold each tag swung out inline, then lift the CSS pre-state.
      tags.forEach((t, i) => swing(t, TILT[i] ?? 0, 0));
      el.classList.add('in');
      ctx.add(() =>
        tags.forEach((t, i) => {
          const o = { p: 0 };
          gsap.to(o, {
            p: 1,
            duration: SWING_S,
            delay: i * STAGGER_S,
            ease: EASE.flat,
            onUpdate: () => swing(t, TILT[i] ?? 0, o.p),
          });
        }),
      );
    });
    return () => {
      stop();
      ctx.revert();
    };
  }, []);

  return (
    <ul ref={ref} className="rs-notes">
      {limits.items.map((item, i) => (
        <li key={item.title} className="rs-note" style={{ '--r': `${TILT[i] ?? 0}deg` } as CSSProperties}>
          <h3 className="rs-h3">{item.title}</h3>
          <p>{item.text}</p>
        </li>
      ))}
    </ul>
  );
}
