/**
 * Holds the place of a piece that a later build step adds, at its final size,
 * so the page already has its real height. Goes away with the last of them.
 */
export function Reserve({ h, w }: { h: number; w?: number }) {
  return <div aria-hidden="true" style={{ height: h, width: w }} />;
}
