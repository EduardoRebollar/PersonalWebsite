'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useInView, useMotionValue, useSpring } from 'motion/react';
import { TRIGGER_ROOT_MARGIN } from './scrollTrigger';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Count-up figure for the broadsheet "The Numbers" bento. Ported from Magic UI's
 * Number Ticker (https://magicui.design/docs/components/number-ticker): a spring
 * drives a motion value from 0 → `value` once the element scrolls into view, and
 * each frame writes an Intl.NumberFormat-grouped string straight to textContent
 * (no per-frame React re-render — matches the site's imperative-loop convention).
 *
 * Gated on motion the same way as CaseStudyShell's `.anim-ok`: the figure is
 * server-rendered at its FINAL value, so no-JS and reduced-motion visitors see
 * the real number with no flash. Only motion-enabled clients swap to 0 (before
 * paint, via the layout effect) to give the count-up somewhere to climb from —
 * React's controlled child is a constant per branch, so it never fights the
 * imperative textContent writes the spring makes.
 */
export function NumberTicker({
  value,
  decimalPlaces = 0,
  className,
}: {
  value: number;
  decimalPlaces?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { damping: 60, stiffness: 100 });
  const isInView = useInView(ref, { once: true, margin: TRIGGER_ROOT_MARGIN });
  const [motionOk, setMotionOk] = useState(false);

  const format = useCallback(
    (n: number) =>
      Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(Number(n.toFixed(decimalPlaces))),
    [decimalPlaces],
  );

  useIsoLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setMotionOk(true);
  }, []);

  useEffect(() => {
    if (motionOk && isInView) motionValue.set(value);
  }, [motionOk, isInView, value, motionValue]);

  useEffect(() => {
    if (!motionOk) return;
    return springValue.on('change', (latest) => {
      if (ref.current) ref.current.textContent = format(latest);
    });
  }, [springValue, motionOk, format]);

  return (
    <span ref={ref} className={className}>
      {motionOk ? format(0) : format(value)}
    </span>
  );
}
