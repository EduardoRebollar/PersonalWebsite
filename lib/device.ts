/**
 * Pure, React-free device check. DeviceDetector runs it inside a useEffect
 * (since it touches `window`) and writes the result to useSceneStore.
 */

export function reducedMotionMatcher(): MediaQueryList | null {
  if (typeof window === 'undefined') return null;
  return window.matchMedia('(prefers-reduced-motion: reduce)');
}
