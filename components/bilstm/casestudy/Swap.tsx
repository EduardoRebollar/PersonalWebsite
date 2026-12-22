'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type Ref,
} from 'react';
import { prefersReducedMotion } from '@/lib/motion';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type SwapProps = {
  as?: ElementType;
  /** Changes in this value make the text dip and settle. Usually the text itself. */
  watch: string;
  className?: string;
  style?: CSSProperties;
  id?: string;
  htmlFor?: string;
  /** Announce the new text to screen readers. */
  live?: 'polite';
  children: ReactNode;
};

/**
 * Text that changes in place (sentences, notes, headings): when `watch`
 * changes it dips to 12% opacity and settles over 0.3 s, so the eye notices
 * the new words. Freshly mounted text uses the CSS `.bl-swap` entrance
 * instead. Nothing moves under reduced motion.
 */
export function Swap({ as, watch, className, style, id, htmlFor, live, children }: SwapProps) {
  const ref = useRef<HTMLElement | null>(null);
  const seen = useRef(watch);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || seen.current === watch) return;
    seen.current = watch;
    if (prefersReducedMotion()) return;
    el.animate(
      [
        { opacity: 0.12, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
  }, [watch]);

  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      htmlFor={htmlFor}
      className={className}
      style={style}
      aria-live={live}
    >
      {children}
    </Tag>
  );
}
