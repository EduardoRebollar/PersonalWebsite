/** Pieces shared by the floor plans drawn in SVG. */

/** Fills the static side of every SVG plan. Rendered once, near the top of the page. */
export function HatchPattern() {
  return (
    <svg width="0" height="0" className="bp-defs" aria-hidden="true">
      <defs>
        <pattern id="bp-hatch" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="11" height="11" fill="#164c9a" />
          <path d="M0 0V11" stroke="#648fd0" strokeWidth="3" />
        </pattern>
      </defs>
    </svg>
  );
}

/** Walls in a plan, over the same walls again as their shadow, down and to the right. */
export function PlanWalls({ d }: { d: string }) {
  return (
    <>
      <path className="bp-wall-shade" transform="translate(9 9)" d={d} />
      <path className="bp-wall-line" d={d} />
    </>
  );
}

/** A wall across a room of height `h`. Its shadow stops short of the outer walls, so it never shows past them. */
export function CrossWall({ x, h }: { x: number; h: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path className="bp-wall-shade" d={`M9 7V${h - 7}`} />
      <path className="bp-wall-line" d={`M0 0V${h}`} />
    </g>
  );
}
