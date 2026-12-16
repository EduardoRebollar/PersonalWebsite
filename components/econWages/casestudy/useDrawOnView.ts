'use client';

import { useEffect, type RefObject } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion } from '@/lib/motion';
import { TRIGGER_ROOT_MARGIN, pastTrigger } from './scrollTrigger';

/**
 * Adds `.is-drawn` to the referenced SVG once it scrolls into view, which drives
 * the CSS chart draw-on (line stroke-draw, signed-area fade, scatter settle) in
 * casestudy.css. Mirrors the Reveal component's IntersectionObserver + interval
 * failsafe and replays on client-side navigation (`usePathname`).
 *
 * No-op under reduced motion: the class is never added, and the CSS pre-state is
 * gated on `.ew-cs.anim-ok` (which CaseStudyShell only sets when motion is
 * allowed), so reduced-motion / no-JS visitors get the fully-drawn chart for free.
 */
export function useDrawOnView(ref: RefObject<SVGSVGElement | null>) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('is-drawn');
    let done = false;
    const draw = () => {
      if (done) return;
      done = true;
      el.classList.add('is-drawn');
      io.disconnect();
      window.clearInterval(failsafe);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) draw();
      },
      { threshold: 0.25, rootMargin: TRIGGER_ROOT_MARGIN },
    );
    io.observe(el);
    const failsafe = window.setInterval(() => {
      if (pastTrigger(el)) draw();
    }, 1500);
    return () => {
      io.disconnect();
      window.clearInterval(failsafe);
    };
  }, [ref, pathname]);
}
