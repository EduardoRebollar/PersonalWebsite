'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { playOnce } from './scrollTrigger';

/** How long the slowest text entrance runs (the 1.1 s sew wipe, plus slack), ms. */
const SETTLE_MS = 1300;
/** Gap between neighbors, ms. Matches the 0.11 s step in casestudy.css. */
const STEP_MS = 110;

/**
 * Plays a text entrance once, when `ref` reaches the text line (88% down the
 * screen). Adds `.in` to start the CSS transition, then `.done` once it has
 * settled (Sewn drops its mask there). The hidden pre-state lives only under
 * `.bl-cs.anim-ok`, so without motion this just adds classes that change
 * nothing. Keyed to the pathname so the entrance replays on every arrival,
 * as AI Wages' Reveal does.
 */
export function useTextArrival(ref: RefObject<HTMLElement | null>, wait: number) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('in', 'done');
    void el.offsetWidth;
    let timer = 0;
    const stop = playOnce(el, 'text', () => {
      el.classList.add('in');
      timer = window.setTimeout(() => el.classList.add('done'), SETTLE_MS + STEP_MS * wait);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [ref, wait, pathname]);
}

type RevealProps = {
  as?: ElementType;
  /** Position among neighbors: each step waits another 0.11 s. */
  wait?: number;
  className?: string;
  style?: CSSProperties;
  id?: string;
  children: ReactNode;
};

/** Body text that rises 28 px and fades in once it arrives. */
export function Reveal({ as, wait = 0, className, style, id, children }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  useTextArrival(ref, wait);
  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn('bl-fade', className)}
      style={wait ? ({ ...style, '--w': wait } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
