'use client';

import type { ReactNode } from 'react';
import { page } from '@/content/data/interactivity/caseStudy';
import { useBackground } from './backgroundContext';
import { Strollers } from './Strollers';

/**
 * The people out for a walk, and the button that stops them and the sketches
 * behind the title. Added after mount and only when motion is allowed, so the
 * HTML never has a button with nothing to pause. `children` are the people,
 * drawn by the server.
 */
export function Background({ children }: { children: ReactNode }) {
  const { isAllowed, isPaused, toggle } = useBackground();
  if (!isAllowed) return null;

  return (
    <>
      <Strollers isPaused={isPaused}>{children}</Strollers>
      <button type="button" className="bp-pause" onClick={toggle}>
        {isPaused ? page.play : page.pause}
      </button>
    </>
  );
}
