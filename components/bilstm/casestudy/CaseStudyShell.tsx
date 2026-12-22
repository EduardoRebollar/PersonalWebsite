'use client';

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Root wrapper for the BiLSTM "sewn" case study. Owns:
 *  - the `.bl-cs` scope (local tokens; every rule in casestudy.css hangs off it),
 *  - the tweed page cloth, and the shared SVG <defs> every other piece points
 *    at: four fabrics plus the spool and yarn-ball clip paths. SVG ids are
 *    document-wide, so all of them carry a `bl-` prefix,
 *  - the `.anim-ok` motion gate: added before paint, only when motion is
 *    allowed, so hidden pre-states never flash and reduced-motion / no-JS
 *    visitors get the finished page.
 *
 * Sections are server-rendered and passed as `children`, so flipping the gate
 * never re-renders them. Mirrors the AI Wages case study's CaseStudyShell.
 */
export function CaseStudyShell({ children }: { children: ReactNode }) {
  const [animOk, setAnimOk] = useState(false);

  useIsoLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setAnimOk(true);
  }, []);

  return (
    <div className={cn('bl-cs', animOk && 'anim-ok')}>
      <svg className="bl-cloth bl-cloth--tweed" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="bl-tweed" width="28" height="14" patternUnits="userSpaceOnUse">
            <path
              d="M-2 5L5 -2M-2 12L12 -2M-2 19L14 3M5 19L14 10M14 3L30 19M14 10L23 19M16 -2L30 12M23 -2L30 5"
              stroke="#0d0d12"
              strokeWidth="2.6"
              fill="none"
            />
          </pattern>
          <pattern id="bl-denim" width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="10" height="10" fill="#25256f" />
            <path d="M-2 7L7 -2M-2 12L12 -2M3 12L12 3" stroke="#3b3b98" strokeWidth="1.7" />
            <path d="M0 0H10M0 5H10" stroke="#17174d" strokeWidth=".9" />
          </pattern>
          <pattern id="bl-canvas" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#fb923c" />
            <path d="M0 1H4M4 5H8" stroke="#ffb476" strokeWidth="2" />
            <path d="M1 4V8M5 0V4" stroke="#e4771f" strokeWidth="2" />
          </pattern>
          <pattern id="bl-cotton" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#f4f5fa" />
            <path d="M0 .5H6M0 3.5H6M.5 0V6M3.5 0V6" stroke="#dcdde8" strokeWidth=".9" />
          </pattern>
          <clipPath id="bl-wound">
            <path d="M-27 -37C-37 -14 -37 14 -27 37H27C37 14 37 -14 27 -37Z" />
          </clipPath>
          <clipPath id="bl-ball-a">
            <circle r="12" />
          </clipPath>
          <clipPath id="bl-ball-b">
            <circle r="93" />
          </clipPath>
        </defs>
        <rect width="100%" height="100%" fill="url(#bl-tweed)" />
      </svg>
      {/* Lamplight on the tweed: a viewport-sized layer that color-dodges onto
          the cloth beneath, so only the threads light up (black stays black). */}
      <div className="bl-loom" aria-hidden="true">
        <div className="bl-loom__light">
          <div className="bl-loom__glow bl-loom__glow--ffnn" />
          <div className="bl-loom__glow bl-loom__glow--bilstm" />
          <div className="bl-loom__sheen" />
        </div>
      </div>
      <div className="bl-body">{children}</div>
    </div>
  );
}
