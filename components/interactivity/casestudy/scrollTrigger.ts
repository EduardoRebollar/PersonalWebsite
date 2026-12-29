/**
 * Play-once trigger for the Interactivity "blueprint" case study. The other
 * case studies fire a piece when its top crosses a line on the screen. Here
 * each piece names how much of itself has to be on screen, because the doors
 * and the crowds only make sense once you can see most of them.
 *
 * Nothing here is tied to scroll position: each piece plays once on arrival and
 * then stays finished (CLAUDE.md rules out scroll-linked animation).
 */

/** How much of a piece has to be on screen before it plays, from 0 to 1. */
export const SHARE = {
  doorway: 1,
  wall: 0.45,
  swap: 0.6,
  tooltip: 0.4,
  tower: 0.2,
  door: 0.6,
  halls: 0.7,
  verdict: 0.6,
  garden: 0.15,
} as const;

/** Browser zoom can leave a fully visible element a hair under a ratio of 1. */
const ALMOST = 0.99;

/**
 * Calls `play` once, when `share` of `el` is on screen, or at once if the page
 * opens already scrolled past it (a reload deep in the page). Returns a cleanup
 * that disconnects the observer.
 */
export function playOnce(el: Element, share: number, play: () => void): () => void {
  const threshold = Math.min(share, ALMOST);
  const io = new IntersectionObserver(
    (entries) => {
      const arrived = entries.some((e) => e.intersectionRatio >= threshold || e.boundingClientRect.bottom < 0);
      if (!arrived) return;
      io.disconnect();
      play();
    },
    { threshold },
  );
  io.observe(el);
  return () => io.disconnect();
}
