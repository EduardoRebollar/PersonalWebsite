'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { measuresSection } from '@/content/data/interactivity/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { OPENS_ON, floorsIn } from './floorPlan';
import { MeasureFloor } from './MeasureFloor';
import { Tower } from './Tower';

/**
 * One measure at a time: its name and counts, the plan of its floor, and the
 * building that picks the floor. `children` are the 24 people.
 */
export function MeasureExplorer({ children }: { children: ReactNode }) {
  const plan = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(OPENS_ON);
  const { measure, counts } = floorsIn.wide[now]!;

  // A floor low in the building can be picked with the plan off screen, so bring it back into view.
  const showPlan = useCallback(() => {
    plan.current?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }, []);

  return (
    <>
      <div className="bp-measure-head">
        <h3>{measure.name}</h3>
        <p aria-live="polite">{measuresSection.counts(counts)}</p>
        <p className="bp-measure-def">{measure.definition}</p>
      </div>
      <div ref={plan} className="bp-measure-plan">
        <MeasureFloor now={now}>{children}</MeasureFloor>
      </div>
      <Tower now={now} onMove={setNow} onStop={showPlan} />
    </>
  );
}
