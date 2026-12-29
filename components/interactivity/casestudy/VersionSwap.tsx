'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RippleButton } from '@/components/ui/cta/RippleButton';
import { studyDesign } from '@/content/data/interactivity/caseStudy';
import type { Half } from './seating';
import { SwapEngine } from './swapEngine';

/**
 * The button that swaps the versions, and the line that says which half of the
 * session the drawing shows. `children` is the drawing. The server renders it
 * with everyone seated, and SwapEngine moves them, so React never renders for a
 * step.
 */
export function VersionSwap({ children }: { children: ReactNode }) {
  const plan = useRef<HTMLDivElement>(null);
  const [half, setHalf] = useState<Half>(1);
  const [engine] = useState(() => new SwapEngine());

  useEffect(() => {
    if (!plan.current) return;
    engine.attach(plan.current, setHalf);
    return () => engine.detach();
  }, [engine]);

  const line = half === 1 ? studyDesign.first : studyDesign.second;

  return (
    <>
      <div ref={plan} className="bp-study-plan">{children}</div>
      <div className="bp-row">
        <RippleButton className="bp-btn" rippleColor="rgba(10, 38, 87, 0.22)" onClick={() => engine.swap()}>
          {half === 1 ? studyDesign.swap : studyDesign.swapBack}
        </RippleButton>
        <p aria-live="polite">
          <strong>{line.lead}</strong> {line.text}
        </p>
      </div>
    </>
  );
}
