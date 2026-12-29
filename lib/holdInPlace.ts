import { flushSync } from 'react-dom';

/**
 * Runs `change` (a state update that resizes something above `el`), then scrolls by
 * however far `el` moved, so the control that was tapped stays under the finger.
 */
export function holdInPlace(el: HTMLElement, change: () => void): void {
  const before = el.getBoundingClientRect().top;
  flushSync(change);
  const moved = el.getBoundingClientRect().top - before;
  if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
}
