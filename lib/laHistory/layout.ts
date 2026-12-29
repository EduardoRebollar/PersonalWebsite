import { useMediaQuery } from '@/lib/useMediaQuery';

// The screen shapes the LA History game lays itself out for. styles/touch.css
// uses the same limits, so change both together.

/** Anything but a desktop with a mouse: drops the 75% shrink, finger-sized controls. */
const SMALL = '(max-width: 1279.98px), (pointer: coarse)';
/** A phone held upright: tabs along the bottom, places slide up from below. */
const PHONE = '(max-width: 639.98px)';
/** The journey sidebar is a drawer that starts closed (or, on a phone, a tab). */
const DRAWER = '(max-width: 1023.98px), (max-width: 1279.98px) and (max-height: 480px)';
/** The concept map gives the whole screen to the canvas; its columns become sheets. */
const SHEETS = '(max-width: 767.98px), (max-width: 1279.98px) and (max-height: 480px)';
/** Sheets come up from the bottom; anywhere else they come in from the right. */
const UPRIGHT = '(max-width: 767.98px) and (min-height: 480.02px)';
/** The main way to point is a finger, so say "tap" and skip hover previews. */
const TOUCH = '(pointer: coarse)';

export type GameLayout = {
  small: boolean;
  phone: boolean;
  drawer: boolean;
  sheets: boolean;
  upright: boolean;
  touch: boolean;
};

export function useGameLayout(): GameLayout {
  return {
    small: useMediaQuery(SMALL),
    phone: useMediaQuery(PHONE),
    drawer: useMediaQuery(DRAWER),
    sheets: useMediaQuery(SHEETS),
    upright: useMediaQuery(UPRIGHT),
    touch: useMediaQuery(TOUCH),
  };
}
