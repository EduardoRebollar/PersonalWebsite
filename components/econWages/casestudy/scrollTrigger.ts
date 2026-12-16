/**
 * Shared scroll-trigger tuning for the AI Wages broadsheet's entrance
 * animations (Reveal, SplitText, NumberTicker, useDrawOnView, WageTimeline,
 * PressLabel). An element animates once it crosses a line TRIGGER_LINE of the
 * way down the viewport — raise the bottom inset to fire later in the scroll.
 */
export const TRIGGER_LINE = 0.72;
/** Bottom inset = 1 − TRIGGER_LINE (kept a literal so motion's `useInView`
    accepts it as a MarginType). Change both together. */
export const TRIGGER_ROOT_MARGIN = '0px 0px -28% 0px' as const;

/** True once the element's top has crossed the trigger line, or — for content
    near the page end that can never scroll that high — once the page is
    scrolled to the bottom with the element on screen. */
export function pastTrigger(el: Element): boolean {
  const r = el.getBoundingClientRect();
  if (r.top < window.innerHeight * TRIGGER_LINE) return true;
  const atBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  return atBottom && r.top < window.innerHeight && r.bottom > 0;
}
