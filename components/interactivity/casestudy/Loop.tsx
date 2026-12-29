'use client';

import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useInViewport } from '@/lib/useInViewport';

/**
 * A drawing that loops, in CSS, only while it's on screen: casestudy.css runs
 * it under `.on` and holds it otherwise. On from the start, so it's already
 * going when the page first paints.
 */
export function Loop({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const isOnScreen = useInViewport(box);

  return (
    <div ref={box} className={cn(className, isOnScreen && 'on')} aria-hidden="true">
      {children}
    </div>
  );
}
