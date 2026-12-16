'use client';

import {
  useEffect,
  useRef,
  type ElementType,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { usePathname } from 'next/navigation';
import { TRIGGER_ROOT_MARGIN, pastTrigger } from './scrollTrigger';

/**
 * Per-element scroll reveal. Every descendant carrying `data-reveal` gains `.in`
 * on its own once it crosses the shared trigger line (scrollTrigger.ts), instead
 * of the whole block revealing at once like <Reveal>. Elements that share a
 * non-empty `data-reveal` value form a group and reveal together the moment the
 * first of them crosses (e.g. the two halves of "The Finding"); a bare
 * `data-reveal` (empty value) reveals on its own. Pair with a `--d` delay in
 * the CSS for a within-group cascade.
 *
 * The hidden pre-state is gated on `.ew-cs.anim-ok` in casestudy.css, so
 * reduced-motion / no-JS visitors see everything settled. Replays on
 * client-side navigation (`usePathname`), like Reveal.
 */
export function useRevealEach(ref: RefObject<HTMLElement | null>) {
  const pathname = usePathname();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (els.length === 0) return;
    els.forEach((el) => el.classList.remove('in'));
    void root.offsetWidth;

    const pending = new Set(els);
    const groupOf = (el: HTMLElement): HTMLElement[] => {
      const key = el.dataset.reveal;
      return key ? els.filter((o) => o.dataset.reveal === key) : [el];
    };
    const reveal = (el: HTMLElement) => {
      for (const g of groupOf(el)) {
        if (!pending.has(g)) continue;
        pending.delete(g);
        g.classList.add('in');
        io.unobserve(g);
      }
      if (pending.size === 0) {
        io.disconnect();
        window.clearInterval(failsafe);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) reveal(e.target as HTMLElement);
        }
      },
      { threshold: 0, rootMargin: TRIGGER_ROOT_MARGIN },
    );
    els.forEach((el) => io.observe(el));

    // Failsafe: catches fast scroll-jumps and page-bottom content that can never
    // reach the trigger line (pastTrigger handles the latter).
    const failsafe = window.setInterval(() => {
      for (const el of Array.from(pending)) if (pastTrigger(el)) reveal(el);
    }, 1000);

    return () => {
      io.disconnect();
      window.clearInterval(failsafe);
    };
  }, [ref, pathname]);
}

type RevealEachProps = {
  as?: ElementType;
  className?: string;
  id?: string;
  children: ReactNode;
};

/** Container form of useRevealEach — wrap server-rendered markup whose
    descendants carry `data-reveal`. */
export function RevealEach({ as, className, id, children }: RevealEachProps) {
  const ref = useRef<HTMLElement | null>(null);
  useRevealEach(ref);
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag ref={ref as Ref<HTMLElement>} id={id} className={className}>
      {children}
    </Tag>
  );
}
