'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { DeviceDetector } from '@/components/a11y/DeviceDetector';

/**
 * Single client boundary for app-wide providers.
 *
 * - MotionConfig reducedMotion="user": motion.* components auto-skip
 *   transforms when the user prefers reduced motion.
 * - DeviceDetector: reads the motion preference on mount and keeps
 *   useSceneStore in sync, for the animated surfaces that check it.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <DeviceDetector />
      {children}
    </MotionConfig>
  );
}
