'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { verdict } from '@/content/data/interactivity/caseStudy';
import { saidItHelped } from '@/content/data/interactivity/measures';
import { cn } from '@/lib/cn';
import { CrossWall, PlanWalls } from './plan';
import { VerdictEngine, WALL_AWAY } from './verdictEngine';
import { PLAN, WALLS, type Sorting } from './verdictPlan';

const { width: W, height: H } = PLAN;
const SORTINGS = ['said', 'scored'] as const satisfies readonly Sorting[];

/** How many people are in a room, and what they have in common. */
function Caption({ x, count, text }: { x: number; count: number; text: string }) {
  return (
    <>
      <text className="bp-num" x={x} y="58">
        {count}
      </text>
      <text x={x} y="84">
        {text}
      </text>
    </>
  );
}

/**
 * The 24 people sorted by what they said about their accuracy, or by what they
 * scored as well. `children` are the people, drawn by the server where they
 * stand to begin with. VerdictEngine moves them and the second wall, so React
 * always renders those as they start.
 */
export function VerdictExplorer({ children }: { children: ReactNode }) {
  const plan = useRef<SVGSVGElement>(null);
  const [sorting, setSorting] = useState<Sorting>('said');
  const [engine] = useState(() => new VerdictEngine());

  useEffect(() => {
    if (!plan.current) return;
    engine.attach(plan.current, setSorting);
    return () => engine.detach();
  }, [engine]);

  const { captions } = verdict;
  const isScored = sorting === 'scored';

  return (
    <div className="bp-verdict">
      <header>
        <h2 id="bp-conclusions">{verdict.heading}</h2>
        <div role="group" aria-label={verdict.sortLabel}>
          {SORTINGS.map((by) => (
            <button
              key={by}
              type="button"
              className="bp-tog"
              aria-pressed={sorting === by}
              onClick={() => engine.sortBy(by)}
            >
              {verdict[by]}
            </button>
          ))}
        </div>
      </header>
      <svg
        ref={plan}
        viewBox={`-16 -16 ${W + 32} ${H + 32}`}
        className="bp-draw"
        role="img"
        aria-label={verdict.drawingLabel}
      >
        <rect className="bp-fill-paper" width={WALLS.saidItHelped} height={H} />
        <rect
          className="bp-fill-interactive"
          x={WALLS.saidItHelped}
          width={W - WALLS.saidItHelped}
          height={H}
        />
        <PlanWalls d={`M0 0H${W}V${H}H0Z`} />
        <CrossWall x={WALLS.saidItHelped} h={H} />
        <g className="bp-wall-higher" transform={`translate(${WALL_AWAY} 0)`} opacity="0">
          <CrossWall x={0} h={H} />
        </g>
        <Caption x={18} count={saidItHelped.unsaid} text={captions.unsaid} />
        <g className={cn('bp-caption', !isScored && 'bp-caption--in')}>
          <Caption x={WALLS.saidItHelped + 24} count={saidItHelped.total} text={captions.saidItHelped} />
        </g>
        <g className={cn('bp-caption', isScored && 'bp-caption--in')}>
          <Caption
            x={WALLS.saidItHelped + 24}
            count={saidItHelped.total - saidItHelped.higher}
            text={captions.notHigher}
          />
          <Caption x={WALLS.higher + 24} count={saidItHelped.higher} text={captions.higher} />
        </g>
        <g>{children}</g>
      </svg>
      <p className="bp-fine" aria-live="polite">
        {isScored ? verdict.filledScored : verdict.filledSaid}
      </p>
    </div>
  );
}
