'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { measuresSection } from '@/content/data/interactivity/caseStudy';
import { PARTICIPANTS } from '@/content/data/interactivity/measures';
import { COUNT_INSET, FloorEngine, OUTER_WALLS } from './floorEngine';
import { GAP, PLAN, openingFloor, type Floor } from './floorPlan';
import { PlanWalls } from './plan';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';

const { width: W, height: H } = PLAN;
/** The handle hangs on the plan's top wall, and needs this much room over it. */
const OVERHEAD = 30;
/** Where the walls stand when the page opens. FloorEngine moves them after that, so React always renders these. */
const { walls: START, counts: AT_START } = openingFloor;

const WAY: Partial<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

/** A wall between two of the floor's rooms, with a gap closed by a thin door. */
function RoomWall({ name, x, opacity }: { name: string; x: number; opacity?: number }) {
  return (
    <g className={name} transform={`translate(${x} 0)`} opacity={opacity}>
      <path className="bp-wall-shade" d={`M9 7V${GAP.from + 9}M9 ${GAP.to + 9}V${H - 7}`} />
      <path className="bp-wall-line" d={`M0 0V${GAP.from}M0 ${GAP.to}V${H}`} />
      <path className="bp-gap-door" d={`M0 ${GAP.from}V${GAP.to}`} />
    </g>
  );
}

/**
 * The plan of one measure's floor: up to three rooms (static, no difference,
 * interactive), each as wide as its share of the people. A count of zero gets
 * no room and no number, except on the interactive side. The handle pushes the
 * walls, and the people behind them. `children` are the people, drawn by the
 * server where they stand on the opening floor.
 */
export function MeasureFloor({ floor, children }: { floor: Floor; children: ReactNode }) {
  const { measure, counts } = floor;
  const plan = useRef<SVGSVGElement>(null);
  const [engine] = useState(() => new FloorEngine(openingFloor));

  useEffect(() => {
    if (!plan.current) return;
    engine.attach(plan.current);
    return () => engine.detach();
  }, [engine]);
  useIsoLayoutEffect(() => engine.show(floor), [engine, floor]);

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const way = WAY[e.key];
    if (!way) return;
    e.preventDefault();
    engine.step(way);
  };

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    engine.grab(e.clientX);
  };

  return (
    <svg
      ref={plan}
      viewBox={`${-OUTER_WALLS / 2} ${-OVERHEAD} ${W + OUTER_WALLS} ${OVERHEAD + H + OUTER_WALLS / 2}`}
      className="bp-draw bp-floor-plan"
      role="group"
      aria-label={measuresSection.floorLabel(measure, counts)}
    >
      <g aria-hidden="true">
        <rect className="bp-fill-static" width={W} height={H} />
        <rect className="bp-fill-paper" x={START.same} width={W - START.same} height={H} />
        <rect className="bp-fill-interactive" x={START.interactive} width={W - START.interactive} height={H} />
        <PlanWalls d={`M0 0H${W}V${H}H0Z`} />
        <RoomWall name="bp-wall-same" x={START.same} opacity={AT_START.static && AT_START.same ? 1 : 0} />
        <RoomWall name="bp-wall-interactive" x={START.interactive} />
        <text className="bp-num" x="16" y="53">
          {counts.static || ''}
        </text>
        <text className="bp-num bp-num-same" x={START.same + COUNT_INSET} y="53">
          {counts.same || ''}
        </text>
        <text className="bp-num" x={W - COUNT_INSET} y="53" textAnchor="end">
          {counts.interactive}
        </text>
        <g>{children}</g>
      </g>
      <g
        className="bp-hold"
        transform={`translate(${START.interactive} 0)`}
        role="slider"
        tabIndex={0}
        aria-label={measuresSection.dividerLabel}
        aria-valuemin={0}
        aria-valuemax={PARTICIPANTS}
        aria-valuenow={counts.static}
        aria-valuetext={measuresSection.dividerValue(counts)}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => engine.drag(e.clientX)}
        onPointerUp={() => engine.drop()}
        onPointerCancel={() => engine.drop()}
      >
        <rect x="-22" width="44" height={H} />
        <circle className="bp-hold-ring" r="29" />
        <circle r="25" />
        <path d="M-5 -9l-9 9 9 9M5 -9l9 9-9 9" />
      </g>
    </svg>
  );
}
