'use client';

import { useEffect } from 'react';
import { useSceneStore } from '@/stores/useSceneStore';

/**
 * PauseOffscreen: marks each homepage section that is well out of view with
 * `data-offscreen`, and globals.css pauses every CSS animation inside it. The
 * page has ~140 small CSS loops (pulses, halos, spinning borders); without this
 * they all keep running wherever you are. Loops driven by JavaScript still pause
 * themselves through `lib/useInViewport`. While the splash covers the page,
 * every section counts as out of view.
 */
export function PauseOffscreen() {
  const pageVisible = useSceneStore((s) => s.pageVisible);

  useEffect(() => {
    const sections = document.querySelectorAll('main > section');
    if (!pageVisible) {
      sections.forEach((section) => section.setAttribute('data-offscreen', ''));
      return;
    }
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
  }, [pageVisible]);

  return null;
}
