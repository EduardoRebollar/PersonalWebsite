'use client';

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { FIRST_YEAR, LAST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import { FADED } from './ChartPlot';
import { SHEETS, SHEET_NAMES, alongPlot, valueIn, yOf, type CountryLine } from './chartMath';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';
import type { ZoomEngine } from './zoomEngine';

/** How far a finger can slip, in px, and still be a tap. */
const SLIP = 6;
/** The year the tooltip stands on when the page opens. */
const OPENS_ON = 2012;
/** ZoomEngine keeps this up to date. React only sets it once. */
const OPENS_AT = { '--at': alongPlot(OPENS_ON, FIRST_YEAR).toFixed(4) } as CSSProperties;

type ChartReadoutProps = {
  engine: ZoomEngine;
  lines: readonly CountryLine[];
  /** The first year showing. */
  from: number;
  focused: string | null;
  /** The id of what names this for screen readers. */
  labelledBy: string;
  /** The chart itself. */
  children: ReactNode;
};

/**
 * The interactive chart's tooltip: exact values for the year under the pointer,
 * or a tap, or the arrow keys. The year lives here so that following the
 * pointer never redraws the chart.
 */
export function ChartReadout({ engine, lines, from, focused, labelledBy, children }: ChartReadoutProps) {
  const live = useRef<HTMLDivElement>(null);
  /** Where a finger came down, and what it turned out to be doing. */
  const touch = useRef({ x: 0, y: 0, doing: 'tap' as 'tap' | 'reading' | 'scrolling' });
  const [year, setYear] = useState<number | null>(OPENS_ON);
  // Zooming in can leave the last year behind. The tooltip then waits at the first one.
  const shown = year === null ? null : Math.max(year, from);

  useIsoLayoutEffect(() => {
    if (!live.current) return;
    engine.attach(live.current);
    return () => engine.detach();
  }, [engine]);

  useIsoLayoutEffect(() => engine.show(shown), [engine, shown]);

  const read = (e: PointerEvent<HTMLDivElement>) => setYear(engine.yearUnder(e.clientX));

  // A finger may only be scrolling past, so the tooltip waits for a tap or a sideways slide.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') touch.current = { x: e.clientX, y: e.clientY, doing: 'tap' };
    else read(e);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = touch.current;
    if (e.pointerType === 'touch' && start.doing !== 'reading') {
      const dx = Math.abs(e.clientX - start.x);
      const dy = Math.abs(e.clientY - start.y);
      if (Math.hypot(dx, dy) > SLIP && start.doing === 'tap') start.doing = dx > dy ? 'reading' : 'scrolling';
      if (start.doing !== 'reading') return;
    }
    read(e);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && touch.current.doing === 'tap') read(e);
  };

  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    // A finger leaves as soon as it lifts, and the arrow keys may still be in use.
    if (e.pointerType === 'touch' || e.currentTarget.contains(document.activeElement)) return;
    setYear(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const now = shown ?? OPENS_ON;
    const next: Partial<Record<string, number>> = {
      ArrowLeft: now - 1,
      ArrowDown: now - 1,
      ArrowRight: now + 1,
      ArrowUp: now + 1,
      Home: from,
      End: LAST_YEAR,
    };
    const target = next[e.key];
    if (target === undefined) return;
    e.preventDefault();
    setYear(engine.nearestShowing(target));
  };

  const values = shown === null ? [] : lines.map((line) => ({ line, value: valueIn(line, shown) }));
  const ranked = [...values].sort((a, b) => b.value - a.value);

  return (
    <div
      ref={live}
      className="bp-live"
      style={OPENS_AT}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      {children}
      <div
        className="bp-readout"
        role="slider"
        tabIndex={0}
        aria-labelledby={labelledBy}
        aria-valuemin={from}
        aria-valuemax={LAST_YEAR}
        aria-valuenow={shown ?? OPENS_ON}
        aria-valuetext={[shown ?? OPENS_ON, ...ranked.map(({ line, value }) => `${line.country} ${value}%`)].join(', ')}
        onFocus={() => setYear(engine.nearestShowing(shown ?? OPENS_ON))}
        onKeyDown={onKeyDown}
      >
        {shown !== null && lines.length > 0 && (
          <>
            {SHEET_NAMES.map((name) => {
              const { width, height, top, bottom } = SHEETS[name];
              return (
                <svg key={name} className={`bp-chart--${name}`} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
                  <g className="bp-cursor">
                    <path d={`M0 ${top}V${bottom}`} />
                    {values.map(({ line, value }) => (
                      <circle
                        key={line.country}
                        cy={yOf(value, SHEETS[name])}
                        r="6.5"
                        fill={line.color}
                        opacity={focused && focused !== line.country ? FADED : 1}
                      />
                    ))}
                  </g>
                </svg>
              );
            })}
            <div className="bp-tip">
              <b>{shown}</b>
              {ranked.map(({ line, value }) => (
                <span key={line.country}>
                  <i style={{ background: line.color }} />
                  {line.country}
                  <em>{value}%</em>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
