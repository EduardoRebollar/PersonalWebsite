/**
 * The splash as it looks before any script has loaded: a black screen with the
 * Enter button, sent as part of the homepage. SpiralSplash swaps it for the
 * animated version once it can run. Without it, a slow phone showed an empty page
 * for a few seconds and then dropped the splash on top.
 *
 * It is hidden until SPLASH_SCRIPT marks the page (`data-intro` on <html>; the
 * rules are in home.css), so it never shows without JavaScript, or on a link
 * straight to a section such as /#work.
 *
 * On a computer it is only the black screen: there Enter fades in, as it always
 * has. Phones and tablets show the button at once.
 */

/** Set in this browser once the visitor has pressed Enter, so the intro plays only once. */
const SEEN_KEY = 'intro-seen';

/** Matches the stylesheet's phones-and-tablets rule, which is what shows the button. */
const SMALL = '(max-width: 1279.98px), (pointer: coarse)';

// Shared with SpiralSplash, so the button doesn't move when the two swap.
export const ENTER_PLACE = 'absolute top-[calc(50%+1rem)] left-1/2 -translate-x-1/2 -translate-y-1/2';
export const ENTER_ROOM = 'relative rounded-full px-16 py-10';
export const ENTER_TEXT =
  'text-2xl font-extralight max-xl:-my-1.5 max-xl:py-1.5 tracking-[0.2em] text-white uppercase';

/**
 * Runs in <head>, before the first paint. It also remembers a press on Enter that
 * comes before the page is ready, and lets the visitor through if the page still
 * hasn't answered it 8 seconds later. Storage is in a `try` because a browser that
 * blocks it throws; there the intro just plays every time.
 */
export const SPLASH_SCRIPT = `(function () {
  if (location.pathname !== '/' || location.hash.length > 1) return;
  try { if (localStorage.getItem('${SEEN_KEY}')) return; } catch (e) {}
  var intro = document.documentElement.dataset;
  intro.intro = 'up';
  function press(e) {
    if (intro.intro !== 'up') return;
    if (e.type === 'click' ? !e.target.closest('.splash-cover button') : e.key !== 'Enter' && e.key !== 'Escape') return;
    intro.intro = 'pressed';
    try { localStorage.setItem('${SEEN_KEY}', '1'); } catch (e) {}
    setTimeout(function () { if (intro.intro) intro.intro = 'lifted'; }, 8000);
  }
  addEventListener('click', press);
  addEventListener('keydown', press);
})();`;

/**
 * Whether there is an intro to play. SPLASH_SCRIPT decides that once per page load,
 * so the mark is missing on a link to a section, once the intro has started, when
 * the visitor has seen it before, and when they came in on another page and followed
 * a link here. `lifted` means they have already been let through.
 */
export function introIsWaiting(): boolean {
  const { intro } = document.documentElement.dataset;
  return intro === 'up' || intro === 'pressed';
}

/** Call when the visitor leaves the intro: from then on this browser skips it. */
export function rememberIntro(): void {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage is blocked, so the intro plays again next time.
  }
}

/** Whether Enter is already on screen, so the animated splash shouldn't fade it in. */
export const coverShowsEnter = () =>
  document.documentElement.dataset.intro !== undefined && window.matchMedia(SMALL).matches;

/** Takes the cover away. Returns whether Enter was pressed while it was up. */
export function removeCover(): boolean {
  const { dataset } = document.documentElement;
  const pressed = dataset.intro === 'pressed';
  delete dataset.intro;
  return pressed;
}

export function SplashCover() {
  return (
    <div className="splash-cover fixed inset-0 bg-black">
      <div className={`splash-cover-enter ${ENTER_PLACE}`}>
        <div className={`${ENTER_ROOM} overflow-hidden`}>
          <button type="button" aria-label="Enter site" className={`cursor-pointer ${ENTER_TEXT}`}>
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}
