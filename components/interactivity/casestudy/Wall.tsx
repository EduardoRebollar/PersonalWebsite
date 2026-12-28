'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { page } from '@/content/data/interactivity/caseStudy';
import { cn } from '@/lib/cn';
import { WallEngine, wallReach } from './wallEngine';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const WAY: Partial<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

type WallProps = {
  /** Where the wall stands, in percent from the left. */
  at: number;
  /** What the handle does, for screen readers. */
  label: string;
  /** What the wall's place says, when it stands for a number. */
  value?: string;
  /** Leave the wall where it's dropped. Otherwise it slides back to `at`. */
  stay?: boolean;
  /** Start here and slide to `at` on arrival. */
  from?: number;
  /** Give the wall a small shove soon after the page opens, to show that it moves. */
  nudge?: boolean;
  /** Hears every move. Has to keep its identity between renders. */
  onMove?: (x: number) => void;
  className?: string;
  /** What each version's room holds. Both fill the whole box; the wall decides how much of each shows. */
  static: ReactNode;
  interactive: ReactNode;
};

/**
 * Two rooms on top of each other, clipped by one custom property (`--w`), with
 * a wall on the line between them that you can drag or move with the arrow
 * keys. The server renders the wall in place; after that WallEngine writes
 * `--w`, and React never renders for a move.
 */
export function Wall({
  at,
  label,
  value = page.wallValue,
  stay = false,
  from,
  nudge = false,
  onMove,
  className,
  static: staticRoom,
  interactive,
}: WallProps) {
  const box = useRef<HTMLDivElement>(null);
  const post = useRef<HTMLDivElement>(null);
  const [engine] = useState(() => new WallEngine({ at, stay, from, nudge }));
  const reach = wallReach(stay);

  useIsoLayoutEffect(() => {
    if (!box.current || !post.current) return;
    engine.attach(box.current, post.current, onMove);
    return () => engine.detach();
  }, [engine, onMove]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const way = WAY[e.key];
    if (!way) return;
    e.preventDefault();
    engine.step(way);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    engine.grab(e.clientX);
  };

  return (
    <div ref={box} className={cn('bp-wall', className)} style={{ '--w': `${at}%` } as CSSProperties}>
      <div className="bp-static">{staticRoom}</div>
      <div className="bp-interactive">{interactive}</div>
      <div
        ref={post}
        className="bp-post"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={reach.min}
        aria-valuemax={reach.max}
        aria-valuenow={Math.round(at)}
        aria-valuetext={value}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => engine.drag(e.clientX)}
        onPointerUp={() => engine.drop()}
        onPointerCancel={() => engine.drop()}
      >
        <span className="bp-grip">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M19 14l-10 10 10 10M29 14l10 10-10 10" />
          </svg>
        </span>
      </div>
    </div>
  );
}
