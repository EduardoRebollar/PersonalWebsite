/**
 * Play-once triggers for the Reddit Sentiment "jukebox" case study. Copied
 * from the BiLSTM page's scrollTrigger.ts, with this page's three lines:
 *
 *  - `draw`: charts and drawn pieces fire when their top crosses 74% down the screen.
 *  - `text`: headings, questions and counters fire earlier, at 90%, so they're
 *    settled before the eye reaches them.
 *  - `fade`: text that fades in (Reveal) waits until 80%, so the fade plays
 *    where it's read rather than finishing at the bottom edge.
 *
 * Nothing here is tied to scroll position: each piece plays once on arrival and
 * then stays finished (CLAUDE.md rules out scroll-linked animation).
 */
import { routeState } from '@/lib/routeState';

export const LINES = {
  draw: { at: 0.74, rootMargin: '0px 0px -26% 0px' },
  text: { at: 0.9, rootMargin: '0px 0px -10% 0px' },
  fade: { at: 0.8, rootMargin: '0px 0px -20% 0px' },
} as const;

export type TriggerLine = keyof typeof LINES;

/**
 * Extra wait, in seconds, for pieces that play as the page opens: arriving
 * from another page plays the site's fade first, which would hide their start.
 * The jukebox's opening waits the same (see `opening()` in jukeboxEngine.ts).
 */
export const openingWait = (): number => (routeState.spaNavigated ? 0.3 : 0);

/** True once the element's top has crossed the trigger line, or, for content
    near the page end that can never scroll that high, once the page is
    scrolled to the bottom with the element on screen. */
export function pastTrigger(el: Element, line: TriggerLine): boolean {
  const r = el.getBoundingClientRect();
  if (r.top < window.innerHeight * LINES[line].at) return true;
  const atBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  return atBottom && r.top < window.innerHeight && r.bottom > 0;
}

/** True if the page can't scroll far enough for the element's top to reach the line: it sits too near the end. */
function belowReach(el: Element, line: TriggerLine): boolean {
  const top = el.getBoundingClientRect().top + window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return top - maxScroll > window.innerHeight * LINES[line].at;
}

/**
 * Calls `play` once, when `el` arrives at `line`. Also fires for an element
 * already scrolled past (a reload deep in the page), and for one too near the
 * page end to ever reach the line, once it's fully on screen (the closing
 * section's links, more so on a tall screen). A 1.5 s safety check catches
 * anything the observers miss after a late layout shift. Returns a cleanup
 * that disconnects everything.
 */
export function playOnce(el: Element, line: TriggerLine, play: () => void): () => void {
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    stop();
    play();
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)) fire();
    },
    { rootMargin: LINES[line].rootMargin },
  );
  io.observe(el);
  const whole = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.99) && belowReach(el, line)) fire();
    },
    { threshold: 0.99 },
  );
  whole.observe(el);
  const failsafe = window.setInterval(() => {
    if (pastTrigger(el, line)) fire();
  }, 1500);
  function stop() {
    io.disconnect();
    whole.disconnect();
    window.clearInterval(failsafe);
  }
  return stop;
}
