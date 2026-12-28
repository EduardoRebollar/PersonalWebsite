/** How long a walk takes to reach its pace, and to stop again, as a share of the whole walk. */
const SOFT = 0.12;
const PACE = 1 / (1 - SOFT);

/** A steady walking pace with a short start and stop. GSAP takes a function as an ease. */
export function walkingPace(k: number): number {
  if (k < SOFT) return (PACE * k * k) / (2 * SOFT);
  if (k > 1 - SOFT) return 1 - (PACE * (1 - k) * (1 - k)) / (2 * SOFT);
  return PACE * (k - SOFT / 2);
}
