// Single-key shortcuts on the map (listed in KeyboardShortcuts.tsx).

/** True while the key belongs to a text box or a dropdown. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable;
}

/** True while a quiz, a concept map, the settings or the tour is open on top of the map. */
export function isCovered(): boolean {
  return !!document.querySelector('.lah-root [aria-modal="true"]:not([aria-hidden="true"])');
}

/**
 * The lower-case key when it is free to act as a map shortcut, otherwise null:
 * not while typing, not as part of a browser shortcut such as Ctrl+R, and not
 * while something else is open.
 */
export function mapShortcut(e: KeyboardEvent): string | null {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return null;
  if (isTyping(e.target) || isCovered()) return null;
  return e.key.toLowerCase();
}
