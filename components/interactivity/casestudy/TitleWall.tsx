'use client';

import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react';
import { Wall } from './Wall';

type TitleWallProps = {
  /** Where the wall stands when the page opens, in whole percent from the left. */
  at: number;
  label: string;
  static: ReactNode;
  interactive: ReactNode;
};

/**
 * The title's wall, and the dimension line above the building that measures how
 * much of each version is showing. The line's numbers are written straight to
 * the DOM as the wall moves.
 */
export function TitleWall({ at, label, static: staticRoom, interactive }: TitleWallProps) {
  const line = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLElement>(null);
  const right = useRef<HTMLElement>(null);

  const measure = useCallback((x: number) => {
    const shown = Math.round(x);
    line.current?.style.setProperty('--w', `${x}%`);
    if (left.current) left.current.textContent = `${shown}%`;
    if (right.current) right.current.textContent = `${100 - shown}%`;
  }, []);

  return (
    <>
      <div ref={line} className="bp-dims" style={{ '--w': `${at}%` } as CSSProperties} aria-hidden="true">
        <span>
          <b ref={left}>{`${at}%`}</b>
        </span>
        <span>
          <b ref={right}>{`${100 - at}%`}</b>
        </span>
      </div>
      <Wall
        at={at}
        label={label}
        stay
        nudge
        onMove={measure}
        className="bp-wall--title"
        static={staticRoom}
        interactive={interactive}
      />
    </>
  );
}
