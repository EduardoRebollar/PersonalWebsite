'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { scarfSentence, types, type Counts, type ToxicType } from '@/content/data/bilstm/caseStudy';
import { EASE } from './ease';
import { Pills, type PillOption } from './Pills';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';
import { playOnce } from './scrollTrigger';
import { Swap } from './Swap';
import { scarfBlock, scarfRows, scarfViewBox, SCARF_STITCHES } from './yarn';

type Side = 'l' | 'r';
/** Running totals: caught, then false alarms, then missed. */
type Cuts = [number, number, number];

const OPTIONS: readonly PillOption<number>[] = types.map((t, i) => ({
  key: i,
  label: (
    <>
      {t.label}
      <br />
      <span className="bl-type__rare">{t.rarity}</span>
    </>
  ),
}));

const cutsOf = (c: Counts): Cuts => [c.caught, c.caught + c.falseAlarms, c.caught + c.falseAlarms + c.missed];
const goalOf = (t: ToxicType): Record<Side, Cuts> => ({ l: cutsOf(t.ffnn), r: cutsOf(t.bilstm) });
const fmt = (v: number) => v.toLocaleString('en-US');

/** Stitch and gap colors per group: everything else, caught, false alarm, missed. */
const KNITS: Record<Side, readonly { id: string; stitch: string; gap: string }[]> = {
  l: [
    { id: 'bl-knit-lb', stitch: '#484853', gap: '#1c1c22' },
    { id: 'bl-knit-l0', stitch: '#8f99fb', gap: '#17174a' },
    { id: 'bl-knit-l1', stitch: '#f4f5fa', gap: '#83849a' },
    { id: 'bl-knit-l2', stitch: '#f472b6', gap: '#6d1f49' },
  ],
  r: [
    { id: 'bl-knit-rb', stitch: '#484853', gap: '#1c1c22' },
    { id: 'bl-knit-r0', stitch: '#fb923c', gap: '#5a2305' },
    { id: 'bl-knit-r1', stitch: '#f4f5fa', gap: '#83849a' },
    { id: 'bl-knit-r2', stitch: '#f472b6', gap: '#6d1f49' },
  ],
};

/** First paint (and the no-JS page): the first type, knitted, at desktop rows. */
const START_ROWS = 42;
const startPaths = (s: Side): string[] => {
  const cuts = goalOf(types[0]!)[s];
  let from = 0;
  return [
    scarfBlock(0, SCARF_STITCHES, s === 'r', START_ROWS),
    ...cuts.map((to) => {
      const d = scarfBlock(from, to, s === 'r', START_ROWS);
      from = to;
      return d;
    }),
  ];
};
const START = { l: startPaths('l'), r: startPaths('r') };
const START_COUNTS: Record<Side, string[]> = {
  l: [types[0]!.ffnn.caught, types[0]!.ffnn.falseAlarms, types[0]!.ffnn.missed].map(fmt),
  r: [types[0]!.bilstm.caught, types[0]!.bilstm.falseAlarms, types[0]!.bilstm.missed].map(fmt),
};

/**
 * Knits the two scarves: the cut points between groups move, and each
 * group's outline and legend count are written straight to the DOM. Knits in
 * from each side once it arrives (1.5 s); changing the type takes 0.9 s.
 */
class ScarfMotion {
  private svgs: SVGSVGElement[] = [];
  private paths: Record<Side, SVGPathElement[]> = { l: [], r: [] };
  private counts: Record<Side, HTMLElement[]> = { l: [], r: [] };
  private cut: Record<Side, Cuts> = { l: [0, 0, 0], r: [0, 0, 0] };
  private goal: Record<Side, Cuts> = goalOf(types[0]!);
  private rows = START_ROWS;
  private arrived = false;
  private calm = false;
  private ctx: gsap.Context | null = null;
  private tween: gsap.core.Tween | null = null;

  attach(root: HTMLElement): () => void {
    this.calm = prefersReducedMotion();
    this.arrived = this.calm;
    this.svgs = Array.from(root.querySelectorAll<SVGSVGElement>('[data-scarf]'));
    (['l', 'r'] as const).forEach((s) => {
      this.paths[s] = ['b', '0', '1', '2'].map((k) => root.querySelector<SVGPathElement>(`[data-knit="${s}${k}"]`)!);
      this.counts[s] = [0, 1, 2].map((k) => root.querySelector<HTMLElement>(`[data-count="${s}${k}"]`)!);
    });
    if (this.arrived) this.cut = { l: [...this.goal.l], r: [...this.goal.r] };
    this.ctx = gsap.context(() => {});
    // Same test as the design: the stage's width, which the section matches.
    const host = root.parentElement ?? root;
    const fit = () => {
      const rows = scarfRows(host.offsetWidth);
      if (rows === this.rows && this.svgs[0]?.getAttribute('data-rows') === String(rows)) return;
      this.rows = rows;
      this.svgs.forEach((v) => {
        v.setAttribute('viewBox', scarfViewBox(rows));
        v.setAttribute('data-rows', String(rows));
      });
      this.paths.l[0]?.setAttribute('d', scarfBlock(0, SCARF_STITCHES, false, rows));
      this.paths.r[0]?.setAttribute('d', scarfBlock(0, SCARF_STITCHES, true, rows));
      this.paint();
    };
    fit();
    this.paint();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    const stop = this.calm
      ? () => {}
      : playOnce(root, 'draw', () => {
          this.arrived = true;
          this.sweep(1.5);
        });
    return () => {
      stop();
      ro.disconnect();
      this.ctx?.revert();
      this.ctx = null;
    };
  }

  show(t: ToxicType) {
    this.goal = goalOf(t);
    if (!this.arrived || !this.ctx) return;
    if (this.calm) {
      this.cut = { l: [...this.goal.l], r: [...this.goal.r] };
      return this.paint();
    }
    this.sweep(0.9);
  }

  private sweep(duration: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.tween?.kill();
    const from = { l: [...this.cut.l] as Cuts, r: [...this.cut.r] as Cuts };
    const goal = this.goal;
    const o = { k: 0 };
    ctx.add(() => {
      this.tween = gsap.to(o, {
        k: 1,
        duration,
        ease: EASE.io,
        onUpdate: () => {
          (['l', 'r'] as const).forEach((s) => {
            this.cut[s] = from[s].map((v, i) => v + (goal[s][i]! - v) * o.k) as Cuts;
          });
          this.paint();
        },
      });
    });
  }

  private paint() {
    (['l', 'r'] as const).forEach((s) => {
      let from = 0;
      this.cut[s].forEach((n, i) => {
        const to = Math.round(n);
        this.paths[s][i + 1]?.setAttribute('d', scarfBlock(from, to, s === 'r', this.rows));
        const el = this.counts[s][i];
        const text = fmt(to - from);
        if (el && el.textContent !== text) el.textContent = text;
        from = to;
      });
    });
  }
}

const LEGEND = ['caught', 'false alarms', 'missed'] as const;

/** One model's scarf: legend with exact counts, then the knit with fringe at both ends. */
function Scarf({ side, t }: { side: Side; t: ToxicType }) {
  const name = side === 'l' ? 'FFNN' : 'BiLSTM';
  const c = side === 'l' ? t.ffnn : t.bilstm;
  const own = side === 'l' ? '#8f99fb' : '#fb923c';
  const swatch = [side === 'l' ? '#8f99fb' : '#fb923c', '#f4f5fa', '#f472b6'];
  const fringe = side === 'l' ? [own, '#484853'] : ['#484853', own];
  return (
    <div className={`bl-scarf bl-scarf--${side}`}>
      <div className="bl-scarf__key">
        <h3 className="bl-scarf__name">{name}</h3>
        <ul className="bl-scarf__legend bl-nums">
          {LEGEND.map((what, i) => (
            <li key={what}>
              <span className="bl-swatch" style={{ background: swatch[i] }} />
              <span>
                <strong data-count={`${side}${i}`}>{START_COUNTS[side][i]}</strong> {what}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bl-scarf__knit">
        <svg
          data-scarf
          viewBox={scarfViewBox(START_ROWS)}
          role="img"
          aria-label={`${name} on ${t.label.toLowerCase()}: ${fmt(c.caught)} caught, ${fmt(c.falseAlarms)} false alarms, ${fmt(c.missed)} missed, out of 7,979`}
        >
          <defs>
            {KNITS[side].map((k) => (
              <pattern key={k.id} id={k.id} width="8" height="6" patternUnits="userSpaceOnUse">
                <rect width="8" height="6" fill={k.gap} />
                <path
                  d="M1.5 -1.2L4 2.6L6.5 -1.2M1.5 4.8L4 8.6L6.5 4.8"
                  fill="none"
                  stroke={k.stitch}
                  strokeWidth="2.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </pattern>
            ))}
          </defs>
          {KNITS[side].map((k, i) => (
            <path
              key={k.id}
              data-knit={`${side}${i === 0 ? 'b' : i - 1}`}
              d={START[side][i]}
              fill={`url(#${k.id})`}
            />
          ))}
        </svg>
        <span className="bl-fringe bl-fringe--l" aria-hidden="true" style={{ '--c': fringe[0] } as CSSProperties} />
        <span className="bl-fringe bl-fringe--r" aria-hidden="true" style={{ '--c': fringe[1] } as CSSProperties} />
      </div>
    </div>
  );
}

/**
 * "7,979 comments, one stitch each": one knitted scarf per model, one stitch
 * per test comment, filled column by column from the model's own side:
 * caught, false alarms, missed, then everything else.
 */
export function Scarves() {
  const [pick, setPick] = useState(0);
  const [motion] = useState(() => new ScarfMotion());
  const boxRef = useRef<HTMLDivElement | null>(null);
  const t = types[pick] ?? types[0]!;
  const say = scarfSentence(t);

  useEffect(() => {
    const root = boxRef.current;
    return root ? motion.attach(root) : undefined;
  }, [motion]);

  useEffect(() => {
    motion.show(t);
  }, [motion, t]);

  return (
    <section className="bl-scarves" aria-labelledby="bl-dots">
      <div className="bl-chart-head bl-chart-head--tight">
        <Sewn id="bl-dots" className="bl-h2">
          7,979 comments, one stitch each
        </Sewn>
        <Reveal wait={2} className="bl-scarves__lede">
          The models had never seen these comments, and people had already marked which ones were
          toxic. Pick a type to see how each model did.
        </Reveal>
      </div>
      <Pills
        options={OPTIONS}
        value={pick}
        onChange={setPick}
        label="Type of toxic comment"
        pillClassName="bl-pill--type"
      />
      <div className="bl-scarves__pair" ref={boxRef}>
        <Scarf side="l" t={t} />
        <Scarf side="r" t={t} />
      </div>
      <Swap watch={say} live="polite" className="bl-scarves__say">
        {say}
      </Swap>
    </section>
  );
}
