/**
 * Pure, React-free device check. DeviceDetector runs it inside a useEffect
 * (since it touches `window`) and writes the result to useSceneStore.
 */

export function reducedMotionMatcher(): MediaQueryList | null {
  if (typeof window === 'undefined') return null;
  return window.matchMedia('(prefers-reduced-motion: reduce)');
}

/**
 * True when the main way to point is a finger. Call it inside event handlers
 * (never while rendering, so the server and client markup stay the same).
 */
export function isTouchScreen(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}
