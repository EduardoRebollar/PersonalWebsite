'use client';

import { useRef, useState, type ReactNode } from 'react';
import { RippleButton } from '@/components/ui/cta/RippleButton';
import { results } from '@/content/data/interactivity/caseStudy';
import { HallEngine } from './hallEngine';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';

/**
 * The button that sends two people down their hallways, and what it shows.
 * `children` is the drawing. The server renders it with both at the end, and
 * HallEngine moves them, so React never renders for a step.
 */
export function HallWalk({ children }: { children: ReactNode }) {
  const { time } = results;
  const drawing = useRef<HTMLDivElement>(null);
  const [isWalking, setIsWalking] = useState(false);
  const [engine] = useState(() => new HallEngine());

  useIsoLayoutEffect(() => {
    if (!drawing.current) return;
    engine.attach(drawing.current, setIsWalking);
    return () => engine.detach();
  }, [engine]);

  return (
    <>
      <div ref={drawing} className="bp-hall-plan">{children}</div>
      <div className="bp-row">
        <RippleButton className="bp-btn" rippleColor="rgba(10, 38, 87, 0.22)" onClick={() => engine.start()}>
          {isWalking ? time.again : time.compare}
        </RippleButton>
        <p>{time.note}</p>
      </div>
    </>
  );
}
