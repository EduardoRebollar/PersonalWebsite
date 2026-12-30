export type PlanetKind = 'crosshair' | 'double' | 'diamond' | 'dot';

type PlanetShapeProps = {
  kind: PlanetKind;
  /** Body radius, in the drawing's units. */
  size: number;
  color: string;
};

/**
 * One of the four field bodies, drawn around (0, 0). Shared by the hero's
 * `OrbitalField` and the 404 page. It has no 'use client' and imports nothing, because
 * whatever the 404 page uses is sent with every page of the site.
 */
export function PlanetShape({ kind, size, color }: PlanetShapeProps) {
  const body = <circle r={size} style={{ fill: color }} />;
  switch (kind) {
    case 'double':
      return (
        <>
          {body}
          <circle r={15} fill="none" style={{ stroke: color }} strokeOpacity={0.38} strokeWidth={1} />
        </>
      );
    case 'diamond':
      return (
        <rect
          x={-size}
          y={-size}
          width={size * 2}
          height={size * 2}
          rx={2}
          transform="rotate(45)"
          style={{ fill: color }}
        />
      );
    case 'crosshair':
      return (
        <>
          {body}
          <line x1={-10} y1={0} x2={10} y2={0} style={{ stroke: color }} strokeWidth={1} strokeOpacity={0.65} />
          <line x1={0} y1={-10} x2={0} y2={10} style={{ stroke: color }} strokeWidth={1} strokeOpacity={0.65} />
        </>
      );
    default:
      return body;
  }
}
