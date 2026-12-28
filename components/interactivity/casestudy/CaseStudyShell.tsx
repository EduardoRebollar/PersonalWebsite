'use client';

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { bpFontVariables } from './fonts';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Root wrapper for the Interactivity "blueprint" case study. Owns:
 *  - the `.bp-cs` scope (local tokens; every rule in casestudy.css hangs off
 *    it) and the page's two fonts, Red Hat Display and Red Hat Text,
 *  - the `.anim-ok` motion gate: added before paint, only when motion is
 *    allowed, so unfinished states never flash and reduced-motion / no-JS
 *    visitors get the finished page.
 *
 * Sections are server-rendered and passed as `children`, so flipping the gate
 * never re-renders them. Mirrors the Reddit case study's CaseStudyShell.
 */
export function CaseStudyShell({ children }: { children: ReactNode }) {
  const [animOk, setAnimOk] = useState(false);

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    setAnimOk(true);
  }, []);

  return <div className={cn('bp-cs', bpFontVariables, animOk && 'anim-ok')}>{children}</div>;
}
