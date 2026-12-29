'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StrollEngine } from './strollEngine';

/** Enough for everyone who can be out at once: a print lasts three seconds. */
const PRINTS = Array.from({ length: 56 }, (_, i) => i);
/** A left shoe, seen from above, 12 by 30. The right one is its mirror image. */
const SOLE =
  'M6 .8C9.4 .8 11.3 4 11 8.6C10.8 12.4 10 15 9.8 17.6H2.4C2.2 14.6 .8 12.2 .9 8C1 3.6 2.8 .8 6 .8ZM2.6 20.6H9.6C9.9 24 9.6 29.2 6.1 29.2C2.6 29.2 2.3 24 2.6 20.6Z';

type StrollersProps = {
  isPaused: boolean;
  /** One <svg> per person, standing at 0,0. */
  children: ReactNode;
};

/**
 * A few outlined people walking the empty strips of the plan, and the
 * footprints they leave. Both lie between the floor and the rooms, so walls,
 * drawings and text stay on top. StrollEngine writes every step straight to
 * the DOM.
 */
export function Strollers({ isPaused, children }: StrollersProps) {
  const prints = useRef<HTMLDivElement>(null);
  const people = useRef<HTMLDivElement>(null);
  const [engine] = useState(() => new StrollEngine());

  useEffect(() => {
    if (!prints.current || !people.current) return;
    engine.attach(people.current, prints.current);
    return () => engine.detach();
  }, [engine]);

  useEffect(() => {
    if (isPaused) engine.pause();
    else engine.play();
  }, [engine, isPaused]);

  return (
    <>
      <div ref={prints} className="bp-prints" aria-hidden="true">
        {PRINTS.map((i) => (
          <svg key={i} viewBox="0 0 12 30" width="12" height="30">
            <path d={SOLE} />
          </svg>
        ))}
      </div>
      <div ref={people} className="bp-strollers" aria-hidden="true">
        {children}
      </div>
    </>
  );
}
