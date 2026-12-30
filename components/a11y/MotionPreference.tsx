'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';

/**
 * Makes `motion` components skip movement for visitors who ask for reduced
 * motion. Wrap every page that uses `motion` in it. It isn't in the root layout
 * because the library would then load on the pages that never use it.
 */
export function MotionPreference({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
