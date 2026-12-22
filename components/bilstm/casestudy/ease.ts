/* =============================================================================
   Easings for the sewn page's GSAP runs. GSAP takes a plain function, so these
   are the design's cubic-beziers solved directly (no CustomEase plugin). Same
   curves as the CSS tokens `--io` and `--out` in casestudy.css.
   ========================================================================== */

/** A cubic-bezier easing, same as CSS (solved by bisection, as in the design). */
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
  /** `--io`: cords, the opening, the edge threads. */
  io: bezier(0.65, 0, 0.35, 1),
  /** `--out`: bars settling on their values. */
  out: bezier(0.16, 1, 0.3, 1),
  /** Word weaving and beads. */
  go: bezier(0.45, 0, 0.2, 1),
  /** Tug of war: leans back slightly before the pull. */
  tug: bezier(0.62, -0.42, 0.18, 1),
  /** The replay: a steady pace. */
  flat: (k: number) => k,
};
