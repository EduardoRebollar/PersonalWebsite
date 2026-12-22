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
import { playOnce, type TriggerLine } from './scrollTrigger';

/**
 * Adds `.in` to `ref` once it reaches `line` (drawn pieces use the 72% line).
 * The drawn piece's hidden pre-state lives in casestudy.css, only under
 * `.bl-cs.anim-ok … .bl-arrive:not(.in)`, so without motion (or without JS)
 * the piece is simply finished. Keyed to the pathname, like useTextArrival.
 */
export function useArrival(ref: RefObject<HTMLElement | null>, line: TriggerLine = 'draw') {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('in');
    return playOnce(el, line, () => {
      void el.offsetWidth; // commit the pre-state so the transition runs
      el.classList.add('in');
    });
  }, [ref, line, pathname]);
}

type ArriveProps = {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  id?: string;
  role?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean;
  children: ReactNode;
};

/**
 * A drawn piece (hoop stitching, care symbols, stitches, yarn length) that
 * plays once when it arrives. Everything inside is plain server-rendered SVG
 * and CSS; this wrapper only times it.
 */
export function Arrive({ as, className, children, ...rest }: ArriveProps) {
  const ref = useRef<HTMLElement | null>(null);
  useArrival(ref);
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag ref={ref as Ref<HTMLElement>} className={className ? `bl-arrive ${className}` : 'bl-arrive'} {...rest}>
      {children}
    </Tag>
  );
}
