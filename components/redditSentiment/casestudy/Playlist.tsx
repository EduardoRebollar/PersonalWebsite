'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { method } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { MarkedText } from './MarkedText';
import { playOnce } from './scrollTrigger';

/** Each card folds down from its top edge: 1.25 s, 0.2 s apart. */
const FOLD_S = 1.25;
const STAGGER_S = 0.2;
/** The fold starts this far up; keep `.rs-cards:not(.in) .rs-card` in casestudy.css in step. */
const LIFT_PX = 28;
const TILT_DEG = 50;
/** The card fades in over this share of the fold, on plain time, so it doesn't pop. */
const FADE_SHARE = 0.4;
/** Numbers on the cards roll once the first card is nearly flat (they arrive with it). */
const COUNT_AT = FOLD_S * 0.7;

/** A card part-way down, `t` is plain time from 0 (folded up, invisible) to 1 (flat). */
function fold(card: HTMLElement, t: number): void {
  if (t >= 1) {
    card.style.opacity = '';
    card.style.transform = '';
    return;
  }
  const rest = 1 - EASE.soft(t);
  card.style.opacity = String(Math.min(1, t / FADE_SHARE));
  card.style.transform = `perspective(1200px) translateY(${(-LIFT_PX * rest).toFixed(1)}px) rotateX(${(TILT_DEG * rest).toFixed(1)}deg)`;
}

/**
 * Section 3, "What made the playlist": three title cards on cream paper,
 * step, name between two pink rules, then the text. They fold down one after
 * another when they reach the draw line. The folded-up state applies only
 * under `.rs-cs.anim-ok` (see `.rs-cards:not(.in)` in casestudy.css).
 */
export function Playlist() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {});
    const stop = playOnce(el, 'draw', () => {
      const cards = Array.from(el.querySelectorAll<HTMLElement>('.rs-card'));
      // Hold each card folded inline, then lift the CSS pre-state.
      cards.forEach((c) => fold(c, 0));
      el.classList.add('in');
      ctx.add(() =>
        cards.forEach((c, i) => {
          const o = { t: 0 };
          gsap.to(o, {
            t: 1,
            duration: FOLD_S,
            delay: i * STAGGER_S,
            ease: 'none',
            onUpdate: () => fold(c, o.t),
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
    <div ref={ref} className="rs-cards">
      {method.steps.map((step, i) => (
        <article
          key={step.title}
          className="rs-card"
          // Marked words highlight once their card has folded flat.
          style={{ '--mark-at': `${(FOLD_S * 0.8 + i * STAGGER_S).toFixed(2)}s` } as CSSProperties}
        >
          <p className="rs-cd">{method.step(i + 1)}</p>
          <h3>{step.title}</h3>
          <p>
            <MarkedText text={step.text} countAt={COUNT_AT} />
          </p>
        </article>
      ))}
    </div>
  );
}
