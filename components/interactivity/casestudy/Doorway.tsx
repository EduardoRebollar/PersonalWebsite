'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { SHARE, playOnce } from './scrollTrigger';

type DoorwayProps = {
  /** Where the gap in the wall is. The places keep every door clear of text, so check any you move. */
  at: 'left' | 'middle' | 'right';
  /** Hinge on the right instead of the left. */
  flip?: boolean;
  /** Hang the door into the room above, where that room has space beside its last row. */
  up?: boolean;
};

/**
 * The wall between two rooms, with a door drawn the way a floor plan draws it:
 * a leaf and the quarter circle it swings through. It opens once, when you
 * reach it. The `on` class is added straight to the element, whose className
 * never changes, so React can't wipe it.
 */
export function Doorway({ at, flip = false, up = false }: DoorwayProps) {
  const wall = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    return playOnce(el, SHARE.doorway, () => el.classList.add('on'));
  }, []);

  return (
    <div
      ref={wall}
      className={cn('bp-doorway', `bp-doorway--${at}`, flip && 'bp-doorway--flip', up && 'bp-doorway--up')}
      aria-hidden="true"
    >
      <i />
      <i />
      <svg viewBox="0 0 112 118" width="112" height="118">
        <path className="bp-doorway-arc" d="M4 106A102 102 0 0 0 106 4" />
        <path className="bp-doorway-leaf" d="M4 4V106" />
      </svg>
    </div>
  );
}
