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

/* Spark geometry — must match `.ew-tl-spark` in casestudy.css: the track starts
   TRACK_TOP px below the list top and ends (TRACK_INSET − TRACK_TOP) px above its
   bottom; the spark band is SPARK_LEN px tall. */
const TRACK_TOP = 10;
const TRACK_INSET = 22;
const SPARK_LEN = 80;

const ERA_ORDER: LiteratureBrief['kind'][] = ['wage', 'theory', 'ai'];

const ERA: Record<LiteratureBrief['kind'], { label: string; sub?: string }> = {
  wage: { label: 'What already shapes pay' },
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

  // "Alive" loop: a spark travels down the spine and each node flashes as it
  // passes. The spark's travel distance (`--tl-track`, px) and each row's
  // arrival fraction (`--tl-at`, 0–1 of the cycle) are measured here and written
  // straight to the DOM, so the CSS keyframes stay in sync with the real layout
  // (re-measured on resize). A live observer toggles `.is-live` so the loop
  // pauses while the timeline is offscreen (the site's offscreen-pause rule).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const track = Math.max(1, el.clientHeight - TRACK_INSET);
      el.style.setProperty('--tl-track', `${track}px`);
      el.querySelectorAll<HTMLLIElement>('.ew-tl-item').forEach((li) => {
        const node = getComputedStyle(li, '::before');
        const y =
          li.offsetTop + parseFloat(node.top) + parseFloat(node.height) / 2 - TRACK_TOP;
        const at = (y + SPARK_LEN / 2) / (track + SPARK_LEN);
        li.style.setProperty('--tl-at', Math.min(1, Math.max(0, at)).toFixed(4));
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const live = new IntersectionObserver((entries) => {
      el.classList.toggle('is-live', entries.some((e) => e.isIntersecting));
    });
    live.observe(el);
    return () => {
      ro.disconnect();
      live.disconnect();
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
        <span className="ew-tl-kicker">Front page</span>
        <div className="ew-tl-head">
          <span className="ew-tl-who">This paper · Rebollar</span>
          <span className="ew-tl-method">SO 2025 · N&nbsp;=&nbsp;{fmt(meta.n)}</span>
        </div>
        <p>
          Every study above finds AI helps beginners most. The salary data shows the reverse:
          AI&rsquo;s payoff <em>grows</em> with experience, widening the gap it was supposed to close.
        </p>
      </div>
    </li>,
  );

  return (
    <ol className="ew-tl" ref={ref}>
      <li className="ew-tl-spark" aria-hidden="true" />
      {rows}
    </ol>
  );
}
