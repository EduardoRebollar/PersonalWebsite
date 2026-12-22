'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { tug, tugPosition } from '@/content/data/bilstm/caseStudy';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';

/**
 * F1 × 100 to one decimal, from the four-decimal value the table under the
 * chart shows (0.5495 reads 55.0, not 54.9), so the two never disagree. The
 * nudge keeps .5s rounding up, as in the design.
 */
const score = (v: number) => ((Math.round(v * 1e4) / 1e4) * 100 + 1e-9).toFixed(1);
const AT = tug.map(tugPosition);

/**
 * Moves the seven flags. Each starts in the middle and is pulled to its
 * place once the chart arrives (1.05 s, 0.09 s apart, leaning back slightly
 * first). The rope plies slide with the flag (`--s`), so the rope looks
 * pulled. Written straight to the DOM.
 */
class TugMotion {
  private rows: HTMLElement[] = [];
  private x: number[] = [];

  attach(root: HTMLElement): () => void {
    const calm = prefersReducedMotion();
    this.rows = Array.from(root.querySelectorAll<HTMLElement>('[data-tug]'));
    this.x = AT.map((v) => (calm ? v : 50));
    const ctx = gsap.context(() => {});
    this.paint();
    const ro = new ResizeObserver(() => this.paint());
    ro.observe(root);
    const stop = calm
      ? () => {}
      : playOnce(root, 'draw', () => {
          ctx.add(() => {
            AT.forEach((goal, i) => {
              const o = { v: this.x[i]! };
              gsap.to(o, {
                v: goal,
                duration: 1.05,
                delay: i * 0.09,
                ease: EASE.tug,
                onUpdate: () => {
                  this.x[i] = o.v;
                  this.paintRow(i);
                },
              });
            });
          });
        });
    return () => {
      stop();
      ro.disconnect();
      ctx.revert();
    };
  }

  private paint() {
    this.rows.forEach((_, i) => this.paintRow(i));
  }

  private paintRow(i: number) {
    const el = this.rows[i];
    const x = this.x[i];
    if (!el || x === undefined) return;
    el.style.setProperty('--x', `${x.toFixed(3)}%`);
    el.style.setProperty('--s', `${(((x - 50) / 100) * el.offsetWidth).toFixed(1)}px`);
  }
}

/**
 * "Tug of war": one rope per type, sorted from the biggest BiLSTM win to the
 * biggest FFNN win, then the average. Each flag sits closer to the model with
 * the better score (F1). The winner's score is white and bold.
 */
export function TugOfWar() {
  const [motion] = useState(() => new TugMotion());
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = boxRef.current;
    return root ? motion.attach(root) : undefined;
  }, [motion]);

  return (
    <div className="bl-tug bl-nums" ref={boxRef}>
      <span className="bl-tug__mid" aria-hidden="true" />
      {tug.map((r, i) => {
        const right = r.bilstm > r.ffnn;
        const last = i === tug.length - 1;
        return (
          <div
            key={r.label}
            className={last ? 'bl-tug__row bl-tug__row--avg' : 'bl-tug__row'}
            data-tug={i}
            style={{ '--x': `${AT[i]!.toFixed(3)}%` } as CSSProperties}
          >
            <span className="bl-tug__rope bl-tug__rope--l" aria-hidden="true" />
            <span className="bl-tug__rope bl-tug__rope--r" aria-hidden="true" />
            <div className="bl-tug__knot">
              <svg viewBox="0 0 44 58" width="44" height="58" aria-hidden="true" focusable="false">
                <path
                  className="bl-tug__tail"
                  d="M19 22L8 56L21 47L26 57L29 23Z"
                  fill="#fff"
                  stroke="#000"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <rect x="11" y="5" width="22" height="28" rx="9" fill="#fff" stroke="#000" strokeWidth="4" />
                <path
                  d="M14 25C20 26 26 22 30 13"
                  fill="none"
                  stroke="#9a9bb0"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bl-tug__label">{r.label}</span>
            </div>
            <span className={`bl-tug__score bl-tug__score--l ${right ? 'bl-lose' : 'bl-win'}`}>
              <span className="bl-sr">FFNN </span>
              {score(r.ffnn)}
            </span>
            <span className={`bl-tug__score bl-tug__score--r ${right ? 'bl-win' : 'bl-lose'}`}>
              <span className="bl-sr">BiLSTM </span>
              {score(r.bilstm)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
