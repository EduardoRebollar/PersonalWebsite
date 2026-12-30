'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type Ref,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { playOnce } from './playOnce';

type RevealProps = {
  as?: ElementType;
  className?: string;
  /** Children cascade in one-by-one instead of as a single block. */
  stagger?: boolean;
  /** `img` swaps the fade-up for an opacity/scale settle + Ken-Burns. */
  variant?: 'img';
  id?: string;
  style?: CSSProperties;
  children: ReactNode;
};

/**
 * Scroll-reveal wrapper for the LA History broadsheet. Content is visible by
 * default (see casestudy.css) — the hidden pre-state only engages once the
 * `.lah-cs` root gains `.anim-ok` (added by CaseStudyShell before paint, and
 * only when prefers-reduced-motion is unset). This component just adds `.in`
 * once the element scrolls into view (playOnce.ts). Print, which has no scrolling,
 * is handled in casestudy.css.
 */
export function Reveal({
  as,
  className,
  stagger,
  variant,
  id,
  style,
  children,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  // Re-run on navigation: returning to the case study via client-side routing
  // can reuse the cached subtree with `.in` still applied from the prior visit,
  // so the entrance would never replay. Keying the effect to the pathname (and
  // resetting `.in` below) makes the reveal fire again on every arrival.
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // On a return visit, clear the last reveal and commit the hidden pre-state (a
    // forced reflow), so re-adding `.in` transitions instead of being a no-op.
    if (el.classList.contains('in')) {
      el.classList.remove('in');
      void el.offsetWidth;
    }
    // Plays once the top is 65% of the way down the screen, so sections fade in a
    // little after they enter from the bottom.
    return playOnce(el, { line: 0.65, share: 0.12 }, () => el.classList.add('in'));
  }, [pathname]);

  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      style={style}
      className={cn(stagger ? 'reveal-stagger' : 'reveal', variant && `r-${variant}`, className)}
    >
      {children}
    </Tag>
  );
}
