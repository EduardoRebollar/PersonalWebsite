import { useEffect, type RefObject } from 'react';

/**
 * Sets `--kb` on an element to how much of the screen the on-screen keyboard
 * covers. A phone keeps fixed panels their full size when the keyboard opens, so
 * a text box along the bottom of one would end up behind it.
 */
export function useKeyboardInset(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => {
      // Pinching the page also shrinks the visible area.
      const covered = view.scale > 1.01 ? 0 : window.innerHeight - view.height - view.offsetTop;
      ref.current?.style.setProperty('--kb', `${Math.max(0, Math.round(covered))}px`);
    };
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, [ref]);
}
