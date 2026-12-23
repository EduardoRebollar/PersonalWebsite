'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { rsFontVariables } from './fonts';
import { Sound } from './sound';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const SoundContext = createContext<Sound | null>(null);

/** The page's one Sound (one AudioContext), for the jukebox, the posts and the knob. */
export function useSound(): Sound {
  const sound = useContext(SoundContext);
  if (!sound) throw new Error('useSound() must be used inside <CaseStudyShell>.');
  return sound;
}

/**
 * Root wrapper for the Reddit Sentiment "jukebox" case study. Owns:
 *  - the `.rs-cs` scope (local tokens; every rule in casestudy.css hangs off
 *    it) and the page's two fonts, Tilt Neon and Yesteryear,
 *  - the mirror-ball hall: a dark wall with soft lights drifting at both
 *    sides, one pixel at a time (see `.rs-hall` in casestudy.css),
 *  - the `.anim-ok` motion gate: added before paint, only when motion is
 *    allowed, so hidden pre-states never flash and reduced-motion / no-JS
 *    visitors get the finished page,
 *  - the page's sound (see sound.ts), shared through `useSound()` and closed
 *    when the page unmounts.
 *
 * Sections are server-rendered and passed as `children`, so flipping the gate
 * never re-renders them. That includes <CrateCovers />, which RedditCaseStudy
 * renders first, so its 23 drawings stay out of the client bundle. Mirrors
 * the BiLSTM case study's CaseStudyShell.
 */
export function CaseStudyShell({ children }: { children: ReactNode }) {
  const [animOk, setAnimOk] = useState(false);
  const [sound] = useState(() => new Sound());

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    setAnimOk(true);
  }, []);

  useEffect(() => () => sound.close(), [sound]);

  return (
    <SoundContext value={sound}>
      <div className={cn('rs-cs', rsFontVariables, animOk && 'anim-ok')}>
        <div className="rs-hall" aria-hidden="true">
          <div>
            <span>
              <i />
            </span>
            <span>
              <i />
            </span>
          </div>
        </div>
        {children}
      </div>
    </SoundContext>
  );
}
