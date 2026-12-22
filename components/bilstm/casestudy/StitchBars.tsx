'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { metrics, types, type Metric, type MetricKey } from '@/content/data/bilstm/caseStudy';
import { EASE } from './ease';
import { Pills, type PillOption } from './Pills';
import { Reveal, useTextArrival } from './Reveal';
import { playOnce } from './scrollTrigger';
import { Swap } from './Swap';

const OPTIONS: readonly PillOption<MetricKey>[] = metrics.map((m) => ({ key: m.key, label: m.label }));
const FIRST = metrics[0]!;
/** Share of the lane the longest bar fills (less on a phone, see `measure`). */
const FULL = 74;

/** Lane `j`: row `j >> 1`, FFNN when even, BiLSTM when odd. */
const valueAt = (m: Metric, j: number): number => {
  const t = types[j >> 1]!;
  return m.value(j % 2 ? t.bilstm : t.ffnn);
};
/** Room kept free at the bar's end for its number. */
const numberGap = (text: string): string => `calc(${(text.length * 0.6).toFixed(1)}em + 20px)`;

/** First paint (and the no-JS page): the finished chart for the first measure. */
const START = types.flatMap((_, row) =>
  [0, 1].map((side) => {
    const v = valueAt(FIRST, row * 2 + side);
    const text = FIRST.format(v);
    return { text, style: { '--p': `${((v / FIRST.max) * FULL).toFixed(3)}%`, '--n': numberGap(text) } as CSSProperties };
  }),
);

/**
 * Drives the twelve bars. Lengths and numbers are written straight to the
 * DOM; while a bar moves, its number reads the bar's own length, so the two
 * never disagree. Bars grow from the middle once the chart arrives (0.6 s,
 * 0.045 s per row), and changing the measure reuses the same motion.
 */
class BarsMotion {
  private lanes: { el: HTMLElement; num: HTMLElement }[] = [];
  private x: number[] = [];
  private settled: boolean[] = [];
  private full = FULL;
  private metric: Metric = FIRST;
  private arrived = false;
  private calm = false;
  private ctx: gsap.Context | null = null;
  private tweens: gsap.core.Tween[] = [];

  attach(root: HTMLElement): () => void {
    this.calm = prefersReducedMotion();
    this.arrived = this.calm;
    this.lanes = Array.from(root.querySelectorAll<HTMLElement>('[data-lane]'), (el) => ({
      el,
      num: el.querySelector<HTMLElement>('[data-num]')!,
    }));
    this.x = this.lanes.map((_, j) => (this.arrived ? this.target(j) : 0));
    this.settled = this.lanes.map(() => true);
    this.ctx = gsap.context(() => {});
    this.measure();
    this.paint();
    const ro = new ResizeObserver(() => {
      this.measure();
      this.paint();
    });
    ro.observe(root);
    const stop = this.calm
      ? () => {}
      : playOnce(root, 'draw', () => {
          this.arrived = true;
          this.go();
        });
    return () => {
      stop();
      ro.disconnect();
      this.ctx?.revert();
      this.ctx = null;
      this.tweens = [];
    };
  }

  /** A new measure: bars move to it once the chart has arrived. */
  show(m: Metric) {
    if (m === this.metric) return;
    this.metric = m;
    if (!this.arrived || !this.ctx) return this.paint();
    if (this.calm) {
      this.x = this.lanes.map((_, j) => this.target(j));
      return this.paint();
    }
    this.go();
  }

  private target(j: number): number {
    return valueAt(this.metric, j) / this.metric.max;
  }

  /** On a phone, keep 60 px free at the end of the lane for the number. */
  private measure() {
    const lw = this.lanes[0]?.el.offsetWidth ?? 0;
    if (lw > 80) this.full = Math.min(FULL, ((lw - 60) / lw) * 100);
  }

  private go() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.tweens.forEach((t) => t.kill());
    this.tweens = [];
    ctx.add(() => {
      this.lanes.forEach((_, j) => {
        const o = { v: this.x[j]! };
        this.settled[j] = false;
        this.tweens.push(
          gsap.to(o, {
            v: this.target(j),
            duration: 0.6,
            delay: (j >> 1) * 0.045,
            ease: EASE.out,
            onUpdate: () => {
              this.x[j] = o.v;
              this.paintLane(j);
            },
            onComplete: () => {
              this.settled[j] = true;
              this.paintLane(j);
            },
          }),
        );
      });
    });
  }

  private paint() {
    this.lanes.forEach((_, j) => this.paintLane(j));
  }

  private paintLane(j: number) {
    const lane = this.lanes[j];
    if (!lane) return;
    const x = this.x[j]!;
    const m = this.metric;
    const text = m.format(this.settled[j] && this.arrived ? valueAt(m, j) : x * m.max);
    lane.el.style.setProperty('--p', `${(x * this.full).toFixed(3)}%`);
    lane.el.style.setProperty('--n', numberGap(text));
    const node = lane.num.firstChild;
    if (node && node.nodeType === Node.TEXT_NODE) {
      if (node.nodeValue !== text) node.nodeValue = text;
    } else lane.num.textContent = text;
  }
}

/**
 * Cross-stitch bars: false alarms, misses, or flags that were right, per type.
 * FFNN bars grow left from the middle, BiLSTM bars right; a thin yarn runs
 * from the page edge to each bar's end. Each bar is a solid color behind a
 * mask of 14 px crosses, so changing the measure only changes a width and a
 * color. The better number in each row is white and bold.
 */
export function StitchBars() {
  const [key, setKey] = useState<MetricKey>(FIRST.key);
  const [motion] = useState(() => new BarsMotion());
  const rowsRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  useTextArrival(headRef, 0);
  const m = metrics.find((q) => q.key === key) ?? FIRST;

  useEffect(() => {
    const root = rowsRef.current;
    return root ? motion.attach(root) : undefined;
  }, [motion]);

  useEffect(() => {
    motion.show(m);
  }, [motion, m]);

  return (
    <section className="bl-bars" aria-labelledby="bl-results">
      <div className="bl-chart-head">
        <div ref={headRef} className="bl-sew bl-bars__head">
          <Swap as="h2" id="bl-results" watch={m.title} live="polite" className="bl-sewn bl-h2 bl-bars__title">
            {m.title}
          </Swap>
        </div>
        <Pills options={OPTIONS} value={key} onChange={setKey} label="Measure" />
        <Reveal as="div">
          <Swap watch={m.note} className="bl-bars__note">
            {m.note}
          </Swap>
        </Reveal>
      </div>
      <div className="bl-sides" aria-hidden="true">
        <span>FFNN</span>
        <span>BiLSTM</span>
      </div>
      <div className="bl-bars__rows bl-nums" ref={rowsRef}>
        {types.map((t, row) => {
          const a = m.value(t.ffnn);
          const b = m.value(t.bilstm);
          const leftWins = m.lowerIsBetter ? a < b : a > b;
          return (
            <div key={t.key} className={row === 3 ? 'bl-bars__row bl-bars__row--rare' : 'bl-bars__row'}>
              {[0, 1].map((side) => {
                const j = row * 2 + side;
                const wins = side === 0 ? leftWins : !leftWins;
                return (
                  <Fragment key={side}>
                    {side === 1 && <span className="bl-bars__label">{t.label}</span>}
                    <div
                      className={`bl-lane bl-lane--${side === 0 ? 'l' : 'r'}`}
                      data-lane={j}
                      style={START[j]!.style}
                    >
                      <span className="bl-lane__yarn" aria-hidden="true" />
                      <span
                        className="bl-lane__bar"
                        aria-hidden="true"
                        style={{ backgroundColor: side === 0 ? m.color.ffnn : m.color.bilstm }}
                      />
                      <span className="bl-lane__num">
                        <span className="bl-sr">{side === 0 ? 'FFNN ' : 'BiLSTM '}</span>
                        <span data-num className={wins ? 'bl-win' : 'bl-lose'}>
                          {START[j]!.text}
                        </span>
                      </span>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
