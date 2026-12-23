'use client';

import type { ReactNode } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** The id of section 2, "The answer". */
export const ANSWER_ID = 'rs-answer';

/**
 * The underlined "skip to the answer" button at the end of the intro. Brings
 * the answer to the middle of the screen: smoothly, or at once under reduced
 * motion.
 */
export function SkipToAnswer({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="rs-jump"
      onClick={() =>
        document.getElementById(ANSWER_ID)?.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center',
        })
      }
    >
      {children}
    </button>
  );
}
