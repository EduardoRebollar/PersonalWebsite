'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { playOnce } from './scrollTrigger';

type ArriveProps = {
  /** How much of it has to be on screen, from SHARE. */
  share: number;
  className: string;
  children: ReactNode;
};

/**
 * A drawing that plays once, in CSS, when you reach it. `on` is added straight
 * to the element, whose className never changes, so React can't wipe it.
 */
export function Arrive({ share, className, children }: ArriveProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return playOnce(el, share, () => el.classList.add('on'));
  }, [share]);

  return (
    <div ref={box} className={className} aria-hidden="true">
      {children}
    </div>
  );
}
