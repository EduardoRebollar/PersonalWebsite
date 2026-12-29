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
/** How often a piece too tall for the screen is looked at on its way in, as a share of itself. */
const LOOKS = Array.from({ length: 20 }, (_, i) => i / 20);

/** `share` of the piece is on screen, or as much as would be if it were no taller than the screen. */
function hasArrived({ intersectionRatio, intersectionRect, rootBounds }: IntersectionObserverEntry, share: number): boolean {
  const screen = rootBounds?.height ?? window.innerHeight;
  return intersectionRatio >= share || intersectionRect.height >= share * screen;
}

/**
 * Calls `play` once, when `share` of `el` is on screen, or at once if the page
 * opens already scrolled past it (a reload deep in the page). Returns a cleanup
 * that disconnects the observer.
 */
export function playOnce(el: Element, share: number, play: () => void): () => void {
  const threshold = Math.min(share, ALMOST);
  // The observer always reports once at the start. A piece flung past later still plays on the way back.
  let isOpening = true;
  const io = new IntersectionObserver(
    (entries) => {
      const isPast = isOpening && entries.some((e) => e.boundingClientRect.bottom < 0);
      isOpening = false;
      if (!isPast && !entries.some((e) => hasArrived(e, threshold))) return;
      io.disconnect();
      play();
    },
    { threshold: [...LOOKS.filter((look) => look < threshold), threshold] },
  );
  io.observe(el);
  return () => io.disconnect();
}
