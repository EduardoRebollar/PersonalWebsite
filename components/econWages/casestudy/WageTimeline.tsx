'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { literature, meta, fmt, type LiteratureBrief } from '@/content/data/econWages/caseStudy';
import { TRIGGER_ROOT_MARGIN, pastTrigger } from './scrollTrigger';
import { useRevealEach } from './RevealEach';

/**
 * "Dispatches from the Literature" as a chronological time spine. The six sources
 * are grouped into eras (decades-old wage-structure priors → the 2018 theory that
 * made it an empirical question → the 2023–25 AI-productivity wave that arrived all
 * at once), closing on a capstone node for THIS paper — whose wage finding runs
 * backwards from every dispatch above.
 *
 * Motion follows the case study's `.anim-ok` + `.in` contract: rows are visible by
 * default and only get the hidden pre-state under `.anim-ok`. A list-level
 * observer adds `.in` to the <ol> on scroll-in, which draws the spine; each era
 * label and entry then reveals on its own as it crosses the trigger line
 * (useRevealEach adds `.in` per <li>).
 */

const ERA_ORDER: LiteratureBrief['kind'][] = ['wage', 'theory', 'ai'];

const ERA: Record<LiteratureBrief['kind'], { label: string; sub?: string }> = {
  wage: { label: 'Wage structure · the priors' },
  theory: { label: 'The question' },
  ai: { label: 'The AI productivity wave', sub: 'three field studies in three years' },
};

export function WageTimeline() {
  const ref = useRef<HTMLOListElement | null>(null);
  const pathname = usePathname();
  // each era label + entry reveals on its own scroll beat (`.in` per <li>);
  // the list-level `.in` below only draws the spine
  useRevealEach(ref);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('in');
    void el.offsetWidth;
    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      el.classList.add('in');
      io.disconnect();
      window.clearInterval(failsafe);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) reveal();
      },
      { threshold: 0.08, rootMargin: TRIGGER_ROOT_MARGIN },
    );
    io.observe(el);
    const failsafe = window.setInterval(() => {
      if (pastTrigger(el)) reveal();
    }, 1500);
    return () => {
      io.disconnect();
      window.clearInterval(failsafe);
    };
  }, [pathname]);

  const sorted = [...literature].sort((a, b) => a.year - b.year);

  const rows: ReactNode[] = [];
  for (const kind of ERA_ORDER) {
    const items = sorted.filter((l) => l.kind === kind);
    if (items.length === 0) continue;
    const era = ERA[kind];
    const wave = kind === 'ai';
    rows.push(
      <li
        className={`ew-tl-era${wave ? ' is-wave' : ''}`}
        data-reveal=""
        key={`era-${kind}`}
      >
        <span className="lbl">{era.label}</span>
        {era.sub && <span className="sub">{era.sub}</span>}
      </li>,
    );
    for (const l of items) {
      rows.push(
        <li
          className={`ew-tl-item${wave ? ' is-wave' : ''}`}
          data-reveal=""
          key={l.authors}
        >
          <div className="ew-tl-year">{l.year}</div>
          <div className="ew-tl-body">
            <div className="ew-tl-head">
              <span className="ew-tl-who">{l.authors}</span>
              <span className="ew-tl-method">{l.method}</span>
            </div>
            <p>{l.finding}</p>
          </div>
        </li>,
      );
    }
  }

  rows.push(
    <li className="ew-tl-item is-capstone" data-reveal="" key="capstone">
      <div className="ew-tl-year">2026</div>
      <div className="ew-tl-body">
        <div className="ew-tl-head">
          <span className="ew-tl-who">This paper · Rebollar</span>
          <span className="ew-tl-method">SO 2025 · N&nbsp;=&nbsp;{fmt(meta.n)}</span>
        </div>
        <p>
          Every study above finds AI lifting juniors most. The wage data runs backwards — AI&rsquo;s
          payoff <em>compounds</em> with experience, widening the gap it was meant to close.
        </p>
      </div>
    </li>,
  );

  return (
    <ol className="ew-tl" ref={ref}>
      {rows}
    </ol>
  );
}
