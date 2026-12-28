import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type WallProps = {
  /** Where the wall stands, in percent from the left. */
  at: number;
  className?: string;
  /** What each version's room holds. Both fill the whole box; the wall decides how much of each shows. */
  static: ReactNode;
  interactive: ReactNode;
};

/**
 * Two rooms on top of each other, clipped by one custom property (`--w`), with
 * the wall standing on the line between them.
 */
export function Wall({ at, className, static: staticRoom, interactive }: WallProps) {
  return (
    <div className={cn('bp-wall', className)} style={{ '--w': `${at}%` } as CSSProperties}>
      <div className="bp-static">{staticRoom}</div>
      <div className="bp-interactive">{interactive}</div>
      <div className="bp-post" aria-hidden="true" />
    </div>
  );
}
