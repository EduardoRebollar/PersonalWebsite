'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { results, type HypothesisTest } from '@/content/data/interactivity/caseStudy';
import { DoorEngine } from './doorEngine';
import { HINGE, LEAF, PLAN, leafTransform, sectorPath, signed, swingPath } from './doorPlan';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';

const { width: W, height: H } = PLAN;
/** Above and below the opening. */
const WALL = `M${HINGE.x} 0V${HINGE.y - 4}M${HINGE.x} ${HINGE.y + LEAF + 8}V${H}`;

const WAY: Partial<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * One hypothesis test, drawn as a door in plan: static on its left, interactive
 * on its right. Shut is no difference, the leaf rests at the estimate, and the
 * pale sector is the 95% confidence interval. You can swing the leaf to read
 * any other value; let go and it swings back. The server renders it at rest,
 * and DoorEngine moves it after that.
 */
export function ConfidenceDoor({ test }: { test: HypothesisTest }) {
  const { door } = results;
  const { low, high, limit, estimate } = test;
  const plan = useRef<SVGSVGElement>(null);
  const leaf = useRef<SVGGElement>(null);
  const [engine] = useState(() => new DoorEngine(test));
  const [reading, setReading] = useState<number | null>(null);

  useIsoLayoutEffect(() => {
    if (!plan.current || !leaf.current) return;
    engine.attach(plan.current, leaf.current, setReading);
    return () => engine.detach();
  }, [engine]);

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    const way = WAY[e.key];
    if (!way) return;
    e.preventDefault();
    engine.step(way);
  };

  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    engine.grab(e.clientX, e.clientY);
  };

  /** Both ends of the swing. */
  const [least, most] = [-limit, limit];
  const value = reading === null ? test.estimateText : signed(reading);
  /** Which side of the interval's edge a moved door is on, or null at rest. */
  const place = reading === null ? null : reading >= low && reading <= high ? door.inside : door.outside;

  return (
    <article className="bp-door">
      <svg ref={plan} viewBox={`0 0 ${W} ${H}`}>
        <g aria-hidden="true">
          <rect className="bp-fill-static" width={HINGE.x} height={H} />
          <rect className="bp-fill-interactive" x={HINGE.x} width={HINGE.x} height={H} />
          <path className="bp-interval" d={sectorPath(low, high, limit)} />
          <path className="bp-swing" d={swingPath(least, most, limit)} />
          <path className="bp-wall-line" d={WALL} />
          <path className="bp-shut" d={`M${HINGE.x} ${HINGE.y}v${LEAF}`} />
          <text x="12" y={H - 13}>
            {door.staticHigher}
          </text>
          <text x={W - 12} y={H - 13} textAnchor="end">
            {door.interactiveHigher}
          </text>
        </g>
        <g
          ref={leaf}
          className="bp-leaf"
          transform={leafTransform(estimate, limit)}
          role="slider"
          tabIndex={0}
          aria-label={door.label(test)}
          aria-valuemin={least}
          aria-valuemax={most}
          aria-valuenow={reading ?? estimate}
          aria-valuetext={place === null ? door.value(test) : door.movedTo(value, place)}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={(e) => engine.drag(e.clientX, e.clientY)}
          onPointerUp={() => engine.drop()}
          onPointerCancel={() => engine.drop()}
        >
          <rect x={HINGE.x - 22} y={HINGE.y} width="44" height={LEAF + 14} />
          <path d={`M${HINGE.x} ${HINGE.y}v${LEAF}`} />
          <circle className="bp-leaf-ring" cx={HINGE.x} cy={HINGE.y + LEAF - 22} r="17" />
          <circle cx={HINGE.x} cy={HINGE.y + LEAF - 22} r="11" />
        </g>
        <circle className="bp-hinge" cx={HINGE.x} cy={HINGE.y} r="8" />
      </svg>
      <h3>
        {test.name}
        <small>{test.unit}</small>
      </h3>
      <p className="bp-reading">
        <b>{value}</b>
        <span>{place ?? door.interval(test)}</span>
      </p>
    </article>
  );
}
