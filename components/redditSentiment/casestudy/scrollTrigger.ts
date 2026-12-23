/**
 * Play-once triggers for the Reddit Sentiment "jukebox" case study. Copied
 * from the BiLSTM page's scrollTrigger.ts, with this page's two lines:
 *
 *  - `draw`: charts and drawn pieces fire when their top crosses 74% down the screen.
 *  - `text`: text fires earlier, at 90%, so copy is settled before the eye reaches it.
 *
 * Nothing here is tied to scroll position: each piece plays once on arrival and
 * then stays finished (CLAUDE.md rules out scroll-linked animation).
 */
export const LINES = {
  draw: { at: 0.74, rootMargin: '0px 0px -26% 0px' },
  text: { at: 0.9, rootMargin: '0px 0px -10% 0px' },
} as const;

export type TriggerLine = keyof typeof LINES;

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

/**
 * Calls `play` once, when `el` arrives at `line`. Also fires for an element
 * already scrolled past (a reload deep in the page), and a 1.5 s safety check
 * catches anything the observer misses after a late layout shift. Returns a
 * cleanup that disconnects everything.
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
  const failsafe = window.setInterval(() => {
    if (pastTrigger(el, line)) fire();
  }, 1500);
  function stop() {
    io.disconnect();
    window.clearInterval(failsafe);
  }
  return stop;
}
