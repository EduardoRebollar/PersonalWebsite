'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { BackgroundContext, type BackgroundState } from './backgroundContext';
import { bpFontVariables } from './fonts';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';

/**
 * Root wrapper for the Interactivity "blueprint" case study. Owns:
 *  - the `.bp-cs` scope (local tokens; every rule in casestudy.css hangs off
 *    it) and the page's two fonts, Red Hat Display and Red Hat Text,
 *  - the `.anim-ok` motion gate: added before paint, only when motion is
 *    allowed, so unfinished states never flash and reduced-motion / no-JS
 *    visitors get the finished page,
 *  - whether the background is paused: `.bp-still` holds the title sketches in
 *    CSS, and Background.tsx reads the rest from BackgroundContext.
 *
 * Sections are server-rendered and passed as `children`, so neither change
 * ever re-renders them. Mirrors the Reddit case study's CaseStudyShell.
 */
export function CaseStudyShell({ children }: { children: ReactNode }) {
  const [animOk, setAnimOk] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    setAnimOk(true);
  }, []);

  const background = useMemo<BackgroundState>(
    () => ({ isAllowed: animOk, isPaused, toggle: () => setIsPaused((was) => !was) }),
    [animOk, isPaused],
  );

  return (
    <BackgroundContext value={background}>
      <div className={cn('bp-cs', bpFontVariables, animOk && 'anim-ok', isPaused && 'bp-still')}>{children}</div>
    </BackgroundContext>
  );
}
