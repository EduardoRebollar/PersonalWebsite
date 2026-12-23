'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from '@/lib/motion';
import { playOnce } from './scrollTrigger';

/** How long the wheels roll, in seconds. Matches `.rs-odo-strip` in casestudy.css. */
const ROLL_S = 1.5;

/**
 * A number in a sentence that rolls up like a mechanical counter when it
 * reaches the text line (90% down the screen), like the words around it, so
 * it rolls as its sentence comes into view. Each digit is a wheel; the
 * ones further right turn more times, as on a real counter, so 900 reads as
 * counting rather than three digits sliding.
 *
 * The real number is always in the page, so screen readers, copying and the
 * finished page use it. Under `.rs-cs.anim-ok` it's transparent and the
 * wheels (aria-hidden) sit on top of it, showing zeros until it arrives. Once
 * they stop, `.done` takes them away again. The number keeps its width the
 * whole time, so the sentence never reflows.
 */
export function Odometer({ value, at = 0.2 }: { value: string; at?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('in', 'done');
    let timer = 0;
    const stop = playOnce(el, 'text', () => {
      el.classList.add('in');
      timer = window.setTimeout(() => el.classList.add('done'), (at + ROLL_S) * 1000 + 60);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [at, pathname]);

  const digits = [...value];
  return (
    <span ref={ref} className="rs-odo" style={{ '--odo-at': `${at}s` } as CSSProperties}>
      <span className="rs-odo-n">{value}</span>
      <span className="rs-odo-wheels" aria-hidden="true">
        {digits.map((d, i) => {
          // Every wheel to the right turns one more full time.
          const turns = Number(d) + 10 * (digits.length - 1 - i);
          return (
            <span key={i}>
              <span className="rs-odo-strip" style={{ '--n': turns } as CSSProperties}>
                {Array.from({ length: turns + 1 }, (_, k) => (
                  <span key={k}>{k % 10}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
