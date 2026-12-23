'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { method } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';

/** Each card folds down from its top edge: 0.95 s, 0.14 s apart. */
const FOLD_S = 0.95;
const STAGGER_S = 0.14;

/** A card part-way down: p = 0 is folded up and invisible, 1 is flat. */
function fold(card: HTMLElement, p: number): void {
  card.style.opacity = p >= 1 ? '' : String(Math.min(1, p * 2));
  card.style.transform =
    p >= 1 ? '' : `perspective(1200px) translateY(${(-46 * (1 - p)).toFixed(1)}px) rotateX(${(70 * (1 - p)).toFixed(1)}deg)`;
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
          const o = { p: 0 };
          gsap.to(o, {
            p: 1,
            duration: FOLD_S,
            delay: i * STAGGER_S,
            ease: EASE.out,
            onUpdate: () => fold(c, o.p),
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
        <article key={step.title} className="rs-card">
          <p className="rs-cd">{method.step(i + 1)}</p>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </article>
      ))}
    </div>
  );
}
