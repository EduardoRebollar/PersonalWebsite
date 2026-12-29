'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { measuresSection } from '@/content/data/interactivity/caseStudy';
import { PARTICIPANTS } from '@/content/data/interactivity/measures';
import { FloorEngine, OUTER_WALLS } from './floorEngine';
import { COUNT_Y, OPENS_ON, SHAPES, floorsIn, roomStyle, roomTransform } from './floorPlan';
import { LAYOUTS, narrowPlace } from './layout';
import { PlanWalls } from './plan';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';

const { width: W, height: H, countAt: COUNT_AT } = SHAPES.wide;
/** The handle hangs on the plan's top wall, and needs this much room over it. */
const OVERHEAD = 30;
/** Where the walls stand when the page opens. FloorEngine moves them after that, so React always renders these. */
const { walls: START, counts: AT_START } = floorsIn.wide[OPENS_ON]!;
const { shape: NARROW, walls: NARROW_START } = floorsIn.narrow[OPENS_ON]!;

const WAY: Partial<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

/** Moved sideways in the wide layout, and to another place in the narrow one. */
const across = (x: number, narrowX: number, y = 0) => ({
  transform: `translate(${x} ${y})`,
  style: narrowPlace(`translate(${narrowX}px, ${y}px)`),
});

/** A wall between two of the floor's rooms, with a gap closed by a thin door. */
function RoomWall({ name, between, opacity }: { name: string; between: 'same' | 'interactive'; opacity?: number }) {
  return (
    <g className={name} {...across(START[between], NARROW_START[between])} opacity={opacity}>
      {LAYOUTS.map((layout) => {
        const { height, gap } = SHAPES[layout];
        return (
          <g key={layout} className={`bp-when-${layout}`}>
            <path className="bp-wall-shade" d={`M9 7V${gap.from + 9}M9 ${gap.to + 9}V${height - 7}`} />
            <path className="bp-wall-line" d={`M0 0V${gap.from}M0 ${gap.to}V${height}`} />
            <path className="bp-gap-door" d={`M0 ${gap.from}V${gap.to}`} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * The plan of floor `now`, for one measure: up to three rooms (static, no
 * difference, interactive), each as wide as its share of the people. A count of
 * zero gets no room and no number, except on the interactive side. The handle
 * pushes the walls, and the people behind them. `children` are the people,
 * drawn by the server where they stand on the opening floor.
 */
export function MeasureFloor({ now, children }: { now: number; children: ReactNode }) {
  const { measure, counts } = floorsIn.wide[now]!;
  const plan = useRef<SVGSVGElement>(null);
  const [engine] = useState(() => new FloorEngine(OPENS_ON));

  useEffect(() => {
    if (!plan.current) return;
    engine.attach(plan.current);
    return () => engine.detach();
  }, [engine]);
  useIsoLayoutEffect(() => engine.show(now), [engine, now]);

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
        <rect
          className="bp-fill-paper"
          width="1"
          height="1"
          transform={roomTransform(START.same, SHAPES.wide)}
          style={narrowPlace(roomStyle(NARROW_START.same, NARROW))}
        />
        <rect
          className="bp-fill-interactive"
          width="1"
          height="1"
          transform={roomTransform(START.interactive, SHAPES.wide)}
          style={narrowPlace(roomStyle(NARROW_START.interactive, NARROW))}
        />
        {LAYOUTS.map((layout) => (
          <g key={layout} className={`bp-when-${layout}`}>
            <PlanWalls d={`M0 0H${SHAPES[layout].width}V${SHAPES[layout].height}H0Z`} />
          </g>
        ))}
        <RoomWall name="bp-wall-same" between="same" opacity={AT_START.static && AT_START.same ? 1 : 0} />
        <RoomWall name="bp-wall-interactive" between="interactive" />
        <text className="bp-num" {...across(COUNT_AT.static, NARROW.countAt.static, COUNT_Y)}>
          {counts.static || ''}
        </text>
        <text
          className="bp-num bp-num-same"
          {...across(START.same + COUNT_AT.same, NARROW_START.same + NARROW.countAt.same, COUNT_Y)}
        >
          {counts.same || ''}
        </text>
        <text
          className="bp-num"
          {...across(W - COUNT_AT.interactive, NARROW.width - NARROW.countAt.interactive, COUNT_Y)}
          textAnchor="end"
        >
          {counts.interactive}
        </text>
        <g>{children}</g>
      </g>
      <g
        className="bp-hold"
        {...across(START.interactive, NARROW_START.interactive)}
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
        <g className="bp-hold-grip">
          <circle className="bp-hold-ring" r="29" />
          <circle r="25" />
          <path d="M-5 -9l-9 9 9 9M5 -9l9 9-9 9" />
        </g>
      </g>
    </svg>
  );
}
