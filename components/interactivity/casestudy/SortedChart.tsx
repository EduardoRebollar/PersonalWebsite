'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type SortedChartProps = {
  /** The button's two names: what pressing it does next. */
  sort: string;
  unsort: string;
  /** How many participants used it. */
  used: string;
  children: ReactNode;
};

/**
 * A chart with a button that sorts its rows. The server draws the rows with
 * both of their places, `--listed` and `--ranked`; `data-sorted` picks one, and
 * CSS slides them there. The button says what it does next, so it isn't also
 * announced as pressed.
 */
export function SortedChart({ sort, unsort, used, children }: SortedChartProps) {
  const [isSorted, setIsSorted] = useState(false);
  return (
    <>
      <div data-sorted={isSorted || undefined}>{children}</div>
      <div className="bp-switch">
        <button
          type="button"
          className={cn('bp-tog', isSorted && 'bp-tog--on')}
          onClick={() => setIsSorted((now) => !now)}
        >
          {isSorted ? unsort : sort}
        </button>
        <p>{used}</p>
      </div>
    </>
  );
}
