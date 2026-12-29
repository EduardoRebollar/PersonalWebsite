'use client';

import { useEffect } from 'react';
import { useSceneStore } from '@/stores/useSceneStore';
import { reducedMotionMatcher } from '@/lib/device';

/**
 * Render-less component that reads the reduced-motion preference on mount and
 * keeps the store in sync if it changes afterward.
 *
 * Mounted once inside <Providers /> in app/providers.tsx. Animated surfaces
 * read the store to decide between moving and holding still.
 */
export function DeviceDetector() {
  const initialize = useSceneStore((s) => s.initialize);
  const setReducedMotion = useSceneStore((s) => s.setReducedMotion);

  useEffect(() => {
    const motionMQ = reducedMotionMatcher();

    initialize({ reducedMotion: motionMQ?.matches ?? false });

    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);

    motionMQ?.addEventListener('change', onMotionChange);

    return () => {
      motionMQ?.removeEventListener('change', onMotionChange);
    };
  }, [initialize, setReducedMotion]);

  return null;
}
