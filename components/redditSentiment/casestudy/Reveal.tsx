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

/**
 * Plays a text entrance once, when `ref` reaches the text line (90% down the
 * screen), by adding `.in`. The hidden pre-state lives only under
 * `.rs-cs.anim-ok`, so without motion this adds a class that changes nothing.
 * Keyed to the pathname so the entrance replays on every arrival, as the
 * BiLSTM and AI Wages pages do. `enabled: false` turns it off, for components
 * that only sometimes fade in.
 */
export function useTextArrival(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    el.classList.remove('in');
    void el.offsetWidth;
    return playOnce(el, 'text', () => el.classList.add('in'));
  }, [ref, enabled, pathname]);
}

type RevealProps = {
  as?: ElementType;
  /** Position among neighbors: each step waits another 0.1 s. */
  wait?: number;
  className?: string;
  style?: CSSProperties;
  id?: string;
  children: ReactNode;
};

/** Text that rises 30 px and fades in once it arrives. */
export function Reveal({ as, wait = 0, className, style, id, children }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  useTextArrival(ref);
  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn('rs-fade', className)}
      style={wait ? ({ ...style, '--w': wait } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
