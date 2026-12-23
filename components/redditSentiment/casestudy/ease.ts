/* =============================================================================
   Easings for the jukebox page's GSAP runs. GSAP takes a plain function, so
   these are the design's cubic-beziers solved directly (no CustomEase plugin).
   Same curves as the CSS tokens `--out` and `--io` in casestudy.css. The
   `bezier` helper is copied from components/bilstm/casestudy/ease.ts.
   ========================================================================== */

/** A cubic-bezier easing, same as CSS (solved by bisection). */
export function bezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 22; i++) {
      const v = at(x1, x2, t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
}

export const EASE = {
  /** `--out`: most arrivals and settles. */
  out: bezier(0.16, 1, 0.3, 1),
  /** `--io`: moves that start and stop at rest. */
  io: bezier(0.65, 0, 0.35, 1),
  /** A gentle arrival with no snap at the start: the playlist cards' fold
      (`out` covers half its distance in the first tenth; this, a quarter). */
  soft: bezier(0.25, 0.6, 0.3, 1),
  /** A steady pace: the neon flicker. */
  flat: (k: number) => k,
};

/**
 * Needles swing past their mark and settle: 1 − e^(−6p)·cos(11p). Run it on
 * linear time. Shared by the gauges and the knob.
 */
export const settle = (p: number): number => (p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(11 * p));
