/**
 * Plays a scroll entrance once, when its element comes up the screen. Shared by
 * Reveal, SplitText and WhisperText.
 *
 * An IntersectionObserver does the work. It reads the live page, so the zoom
 * montage growing to 300vh after load can't leave a trigger in the wrong place.
 * Two checks back it up, each running once for the whole page:
 *  - Pieces at the very bottom (the colophon's links) can't scroll up as far as
 *    their line, so they play when the page reaches its end.
 *  - A slow timer catches anything already past its line, such as after a jump.
 * Neither plays a piece the reader hasn't reached, because the cover can hold
 * the page at the top for a while.
 */

interface Waiting {
  el: HTMLElement;
  /** How far down the screen the piece plays: 0.65 is 65% of the way down. */
  line: number;
  play: () => void;
}

const CHECK_EVERY = 1500;

const waiting = new Set<Waiting>();
let timer = 0;

function playAtPageBottom() {
  const bottom = document.documentElement.scrollHeight - 2;
  if (window.innerHeight + window.scrollY < bottom) return;
  for (const { el, play } of [...waiting]) {
    const { top, bottom: end } = el.getBoundingClientRect();
    if (top < window.innerHeight && end > 0) play();
  }
}

function playPassed() {
  for (const { el, line, play } of [...waiting]) {
    if (el.getBoundingClientRect().top < window.innerHeight * line) play();
  }
  playAtPageBottom();
}

function wait(item: Waiting) {
  if (waiting.size === 0) {
    window.addEventListener('scroll', playAtPageBottom, { passive: true });
    timer = window.setInterval(playPassed, CHECK_EVERY);
  }
  waiting.add(item);
}

function forget(item: Waiting) {
  if (!waiting.delete(item) || waiting.size > 0) return;
  window.removeEventListener('scroll', playAtPageBottom);
  window.clearInterval(timer);
}

/**
 * Calls `play` once. `share` is how much of the element has to be above the line
 * first. Returns a function that calls it off.
 */
export function playOnce(
  el: HTMLElement,
  { line, share }: { line: number; share: number },
  play: () => void,
): () => void {
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) item.play();
    },
    { threshold: share, rootMargin: `0px 0px ${Math.round((line - 1) * 100)}% 0px` },
  );
  const stop = () => {
    io.disconnect();
    forget(item);
  };
  const item: Waiting = {
    el,
    line,
    play: () => {
      stop();
      play();
    },
  };
  io.observe(el);
  wait(item);
  return stop;
}
