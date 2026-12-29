'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { verdict } from '@/content/data/interactivity/caseStudy';
import { saidItHelped } from '@/content/data/interactivity/measures';
import { cn } from '@/lib/cn';
import { LAYOUTS, narrowPlace } from './layout';
import { CrossWall, PlanWalls } from './plan';
import { VerdictEngine, wallAway } from './verdictEngine';
import { SHAPES, WALLS, type Sorting } from './verdictPlan';

const { width: W, height: H } = SHAPES.wide;
const SORTINGS = ['said', 'scored'] as const satisfies readonly Sorting[];

/** Between a wall and the count beside it. */
const INSET = { outer: 18, inner: 24, narrow: 14 } as const;

type CaptionProps = { x: number; narrowX: number; count: number; text: string };

/** How many people are in a room, and what they have in common. In a narrow room only the count fits. */
function Caption({ x, narrowX, count, text }: CaptionProps) {
  return (
    <>
      <text className="bp-num" transform={`translate(${x} 58)`} style={narrowPlace(`translate(${narrowX}px, 53px)`)}>
        {count}
      </text>
      <text className="bp-when-wide" x={x} y="84">
        {text}
      </text>
    </>
  );
}

/** Just inside the room that starts at a wall, in both layouts. */
const beside = (wall: keyof (typeof WALLS)['wide']) => ({
  x: WALLS.wide[wall] + INSET.inner,
  narrowX: WALLS.narrow[wall] + INSET.narrow,
});

/** Over the narrow plan: what the people in each room have in common, each as wide as its room. */
function RoomNames({ isScored }: { isScored: boolean }) {
  const { captions } = verdict;
  const { unsaid, total, higher } = saidItHelped;
  const shareOf = (people: number): CSSProperties => ({ flex: `${people} 0 0` });
  return (
    <div className="bp-room-names" aria-hidden="true" style={{ gridTemplateColumns: `${unsaid}fr ${total}fr` }}>
      <span>{captions.unsaid}</span>
      <p className={cn('bp-caption', !isScored && 'bp-caption--in')}>
        <span>{captions.saidItHelped}</span>
      </p>
      <p className={cn('bp-caption', isScored && 'bp-caption--in')}>
        <span style={shareOf(total - higher)}>{captions.notHigher}</span>
        <span style={shareOf(higher)}>{captions.higher}</span>
      </p>
    </div>
  );
}

/**
 * The 24 people sorted by what they said about their accuracy, or by what they
 * scored as well. `children` are the people, drawn by the server where they
 * stand to begin with. VerdictEngine moves them and the second wall, so React
 * always renders those as they start.
 */
export function VerdictExplorer({ children }: { children: ReactNode }) {
  const plan = useRef<HTMLDivElement>(null);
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
      <RoomNames isScored={isScored} />
      <div ref={plan} className="bp-verdict-plan">
        <svg
          viewBox={`-16 -16 ${W + 32} ${H + 32}`}
          className="bp-draw"
          role="img"
          aria-label={verdict.drawingLabel}
        >
          {LAYOUTS.map((layout) => {
            const { width, height } = SHAPES[layout];
            const { saidItHelped: wall } = WALLS[layout];
            return (
              <g key={layout} className={`bp-when-${layout}`}>
                <rect className="bp-fill-paper" width={wall} height={height} />
                <rect className="bp-fill-interactive" x={wall} width={width - wall} height={height} />
                <PlanWalls d={`M0 0H${width}V${height}H0Z`} />
                <CrossWall x={wall} h={height} />
              </g>
            );
          })}
          <g
            className="bp-wall-higher"
            transform={`translate(${wallAway('wide')} 0)`}
            style={narrowPlace(`translate(${wallAway('narrow')}px, 0px)`)}
            opacity="0"
          >
            {LAYOUTS.map((layout) => (
              <g key={layout} className={`bp-when-${layout}`}>
                <CrossWall x={0} h={SHAPES[layout].height} />
              </g>
            ))}
          </g>
          <Caption x={INSET.outer} narrowX={INSET.narrow} count={saidItHelped.unsaid} text={captions.unsaid} />
          <g className={cn('bp-caption', !isScored && 'bp-caption--in')}>
            <Caption {...beside('saidItHelped')} count={saidItHelped.total} text={captions.saidItHelped} />
          </g>
          <g className={cn('bp-caption', isScored && 'bp-caption--in')}>
            <Caption
              {...beside('saidItHelped')}
              count={saidItHelped.total - saidItHelped.higher}
              text={captions.notHigher}
            />
            <Caption {...beside('higher')} count={saidItHelped.higher} text={captions.higher} />
          </g>
          <g>{children}</g>
        </svg>
      </div>
      <p className="bp-fine" aria-live="polite">
        {isScored ? verdict.filledScored : verdict.filledSaid}
      </p>
    </div>
  );
}
