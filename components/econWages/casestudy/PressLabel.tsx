'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ElementType,
  type ReactNode,
  type Ref,
} from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { TRIGGER_ROOT_MARGIN } from './scrollTrigger';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Hold the settle a beat after the label enters, so the tracking + rule-draw read
// as a considered beat rather than firing the instant the edge appears.
const REVEAL_DELAY = 220;

interface PressLabelProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}

/**
 * A section-divider label with the broadsheet's "hot-metal press" settle: it
 * opens with wide letter-spacing and a violet underline rule collapsed to zero
 * width, then — once it scrolls in — the tracking eases to normal and the rule
 * draws left-to-right beneath it. This replaces the LA-History-shared glint
 * shimmer, giving the econ dividers a distinct typeset feel.
 *
 * The visual is pure CSS (`.ew-press` + `.is-in` in casestudy.css, gated on the
 * root's `.anim-ok` so reduced-motion / no-JS keep the plain, drawn label); this
 * component only times the class. A live IntersectionObserver adds `.is-in` once
 * the label scrolls in (after a short delay) and removes it while offscreen (the
 * site's pause-when-out-of-view convention), so the settle replays on re-entry.
 * Re-runs on client-side navigation so the effect replays on every arrival.
 */
export function PressLabel({ children, as, className }: PressLabelProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    el.classList.remove('is-in');
    let revealed = false;
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        const onscreen = entries.some((e) => e.isIntersecting);
        if (onscreen) {
          if (revealed) {
            el.classList.add('is-in');
          } else {
            revealed = true;
            timer = window.setTimeout(() => el.classList.add('is-in'), REVEAL_DELAY);
          }
        } else {
          window.clearTimeout(timer);
          el.classList.remove('is-in');
        }
      },
      { threshold: 0.2, rootMargin: TRIGGER_ROOT_MARGIN },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      el.classList.remove('is-in');
    };
  }, [pathname]);

  const Tag = (as ?? 'span') as ElementType;
  return (
    <Tag ref={ref as Ref<HTMLElement>} className={cn('ew-press', className)}>
      {children}
    </Tag>
  );
}
