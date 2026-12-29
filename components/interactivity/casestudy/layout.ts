import type { CSSProperties } from 'react';

/* =============================================================================
   Drawings that take another shape in a narrow room. casestudy.css decides
   which one shows, by the width of the room, and says so in `--layout`, so the
   widths are written down once.

   People are most of this page, so a crowd is never drawn twice. The server
   gives everything both of its places: the wide one as its `transform`, and the
   narrow one in `--narrow`, which the stylesheet uses instead. That's right
   before any script runs, and without scripts too. An engine that takes over
   forgets `--narrow` and writes the transform for the layout on show.
   ========================================================================== */

export type Layout = 'wide' | 'narrow';

export const LAYOUTS: readonly Layout[] = ['wide', 'narrow'];

/** The layout on show, for anything inside a piece that has two. */
export const layoutOf = (el: Element): Layout =>
  getComputedStyle(el).getPropertyValue('--layout').trim() === 'narrow' ? 'narrow' : 'wide';

/** Tells `onLayout` which layout is on show, soon after the call and again whenever it changes. */
export function watchLayout(el: Element, onLayout: (layout: Layout) => void): () => void {
  let now: Layout | null = null;
  const observer = new ResizeObserver(() => {
    const next = layoutOf(el);
    if (next === now) return;
    now = next;
    onLayout(next);
  });
  observer.observe(el);
  return () => observer.disconnect();
}

/** `transform` is CSS, so its lengths need units. */
export const narrowPlace = (transform: string): CSSProperties => ({ '--narrow': transform }) as CSSProperties;

/** From here on, the `transform` attribute says where something is, in either layout. */
export const forgetNarrow = (el: Element): void => {
  if (el instanceof SVGElement) el.style.removeProperty('--narrow');
};
