'use client';

import { memo, useCallback, useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { measuresSection } from '@/content/data/interactivity/caseStudy';
import type { Tally } from '@/content/data/interactivity/measures';
import { cn } from '@/lib/cn';
import { floorsIn } from './floorPlan';
import { SHARE, playOnce } from './scrollTrigger';
import { useLayout } from './useLayout';

const floors = floorsIn.wide;
const LAST = floors.length - 1;
const WAY: Partial<Record<string, -1 | 1>> = { ArrowUp: -1, ArrowDown: 1 };

const isOutcome = (floor: number): boolean => floors[floor]!.measure.kind === 'outcome';

/** How far down the building a floor is: `--n` floors, and one gap for the outcome measures. casestudy.css adds it up. */
const level = (floor: number) => ({ '--n': floor, '--gaps': isOutcome(floor) ? 1 : 0 }) as CSSProperties;

/** One window per person: hatched `s`, empty, lit `i`, and crossed out `x` for anyone without a usable timing. */
function Windows({ counts }: { counts: Tally }) {
  const { static: left, same, counted } = counts;
  return (
    <span className="bp-windows" aria-hidden="true">
      <span>
        {floors[0]!.spots.map((_, i) => (
          <i key={i} className={i >= counted ? 'x' : i < left ? 's' : i < left + same ? undefined : 'i'} />
        ))}
      </span>
    </span>
  );
}

type TowerFloorProps = {
  floor: number;
  isNow: boolean;
  /** Without the lift, the keyboard stops at every name. With it, the lift is the one stop. */
  hasLift: boolean;
  onPick: (floor: number) => void;
};

/** One measure: its name, its windows and its counts. */
const TowerFloor = memo(function TowerFloor({ floor, isNow, hasLift, onPick }: TowerFloorProps) {
  const { measure, counts } = floors[floor]!;
  const startsOutcomes = isOutcome(floor) && !isOutcome(floor - 1);
  return (
    <li className={cn(isNow && 'bp-now', startsOutcomes && 'bp-first-outcome')} style={level(floor)}>
      <button
        type="button"
        tabIndex={hasLift ? -1 : undefined}
        aria-current={isNow ? 'true' : undefined}
        onClick={() => onPick(floor)}
      >
        {measure.name}
      </button>
      <Windows counts={counts} />
      <span className="bp-sr">{measuresSection.counts(counts)}</span>
      <b aria-hidden="true">{counts.static}</b>
      <b aria-hidden="true">{counts.same}</b>
      <b aria-hidden="true">{counts.interactive}</b>
    </li>
  );
});

type TowerProps = {
  /** The floor on show. */
  now: number;
  /** The lift passes a floor, or reaches it. */
  onMove: (floor: number) => void;
  /** It has stopped there. */
  onStop: () => void;
};

/**
 * The building from the street: 17 measures as 17 floors, with a lift that
 * picks one. Drag the lift, press anywhere in its shaft, use the up and down
 * arrows, or press a measure's name. A narrow room has no space for the lift,
 * and there each floor is one button. The windows light up once, from the ground
 * up. `on` goes straight to the element, whose className never changes.
 */
export function Tower({ now, onMove, onStop }: TowerProps) {
  const { groups, columns, liftLabel } = measuresSection;
  const tower = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const hasLift = useLayout(tower) === 'wide';

  useEffect(() => {
    const el = tower.current;
    if (!el) return;
    return playOnce(el, SHARE.tower, () => el.classList.add('on'));
  }, []);

  const goTo = useCallback(
    (floor: number) => {
      onMove(floor);
      onStop();
    },
    [onMove, onStop],
  );

  /** Takes the lift to the floor nearest the pointer. */
  const follow = (clientY: number) => {
    const distances = [...(list.current?.children ?? [])].map((row) => {
      const { top, height } = row.getBoundingClientRect();
      return Math.abs(top + height / 2 - clientY);
    });
    onMove(distances.indexOf(Math.min(...distances)));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    follow(e.clientY);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const way = WAY[e.key];
    if (!way) return;
    e.preventDefault();
    goTo(Math.min(LAST, Math.max(0, now + way)));
  };

  return (
    <div ref={tower} className="bp-tower">
      <div className="bp-roof" aria-hidden="true">
        <svg viewBox="0 0 700 40" preserveAspectRatio="none">
          <path d="M0 38H700M20 38V26H680V38" />
        </svg>
        <i />
      </div>
      <div className="bp-tower-body">
        <span className="bp-tower-group bp-tower-group--survey">
          <b>{groups.survey}</b>
        </span>
        <span className="bp-tower-group bp-tower-group--outcome">
          <b>{groups.outcome}</b>
        </span>
        <ul ref={list}>
          {floors.map(({ measure }, floor) => (
            <TowerFloor key={measure.name} floor={floor} isNow={floor === now} hasLift={hasLift} onPick={goTo} />
          ))}
        </ul>
        <div
          className="bp-shaft"
          onPointerDown={onPointerDown}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && follow(e.clientY)}
          onPointerUp={onStop}
          onPointerCancel={onStop}
        >
          {floors.map(({ measure }, floor) => (
            <i key={measure.name} style={level(floor)} />
          ))}
          <div
            className="bp-lift"
            role="slider"
            tabIndex={0}
            aria-label={liftLabel}
            aria-orientation="vertical"
            aria-valuemin={1}
            aria-valuemax={floors.length}
            aria-valuenow={floors.length - now}
            aria-valuetext={floors[now]!.measure.name}
            onKeyDown={onKeyDown}
            style={level(now)}
          >
            <svg viewBox="0 0 30 24" aria-hidden="true">
              <path d="M9 10l6-6 6 6M9 14l6 6 6-6" />
            </svg>
          </div>
        </div>
      </div>
      <div className="bp-tower-ground" aria-hidden="true" />
      <div className="bp-tower-columns" aria-hidden="true">
        <span>{columns.static}</span>
        <span>{columns.same}</span>
        <span>{columns.interactive}</span>
      </div>
    </div>
  );
}
