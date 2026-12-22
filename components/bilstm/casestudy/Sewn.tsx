'use client';

import { useRef, type CSSProperties, type ElementType, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/cn';
import { useTextArrival } from './Reveal';

/** Which cloth the satin text sits on; each has its own thread pair. */
export type SewnVariant = 'default' | 'cotton' | 'orange';

type SewnProps = {
  as?: ElementType;
  variant?: SewnVariant;
  /** Position among neighbors: each step waits another 0.11 s. */
  wait?: number;
  className?: string;
  style?: CSSProperties;
  id?: string;
  children: ReactNode;
};

/**
 * Satin-stitch text: a fine 101° thread gradient clipped to the letters. It is
 * "sewn in" once, left to right, by a soft-edged mask whose position is the
 * registered `--bl-m` property, while the line rises 14 px.
 *
 * The heading is deliberately not split into words or letters: the satin
 * gradient has to run unbroken across the whole line. Colored runs inside it
 * (`.bl-satin-ffnn`, `.bl-satin-bilstm`) are plain spans.
 */
export function Sewn({
  as,
  variant = 'default',
  wait = 0,
  className,
  style,
  id,
  children,
}: SewnProps) {
  const ref = useRef<HTMLElement | null>(null);
  useTextArrival(ref, wait);
  const Tag = (as ?? 'h2') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn('bl-sewn bl-sew', variant !== 'default' && `bl-sewn--${variant}`, className)}
      style={wait ? ({ ...style, '--w': wait } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
