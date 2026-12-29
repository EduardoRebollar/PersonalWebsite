'use client';

import { useEffect } from 'react';

/**
 * PauseOffscreen: marks each homepage section that is well out of view with
 * `data-offscreen`, and globals.css pauses every CSS animation inside it. The
 * page has ~140 small CSS loops (pulses, halos, spinning borders); without this
 * they all keep running wherever you are. Loops driven by JavaScript still pause
 * themselves through `lib/useInViewport`.
 */
export function PauseOffscreen() {
  useEffect(() => {
    const sections = document.querySelectorAll('main > section');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting);
        }
      },
      { rootMargin: '100px 0px' },
    );
    sections.forEach((section) => io.observe(section));
    return () => io.disconnect();
  }, []);

  return null;
}
