import { prefersReducedMotion } from '@/lib/motion';

/** Breathing room under the viewport edge when the grid is framed from below. */
const GAP = 16;
/** Fixed nav (h-16 = 64px) plus breathing room. */
const NAV_CLEAR = 88;

/** At this width the project card sits above the index (`.prod-grid` in globals.css). */
export function isWorkStacked(): boolean {
  return window.matchMedia('(max-width: 980px)').matches;
}

/**
 * Where "See work" and the nav's Work button land. Side by side, the whole grid
 * fits on screen, so its bottom edge meets the bottom of the viewport. Stacked,
 * the grid is taller than the screen and that would skip straight past the card,
 * so the heading goes under the nav instead.
 */
export function scrollToWork(): void {
  const grid = document.getElementById('work-controls');
  if (!grid) return;
  const heading = document.getElementById('work-heading');
  const top =
    isWorkStacked() && heading
      ? window.scrollY + heading.getBoundingClientRect().top - NAV_CLEAR
      : window.scrollY + grid.getBoundingClientRect().bottom - window.innerHeight + GAP;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
