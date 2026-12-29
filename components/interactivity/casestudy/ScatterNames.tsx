'use client';

import { useEffect, useRef, useState } from 'react';
import { useHunt } from './KeyHunt';
import { PLOT, ROOMY, nameDots, type Fit } from './scatterMath';

/** Between a name and the edge of the chart's room, in pixels. */
const CLEAR = 10;
/** The size of the names on screen, whatever the size of the drawing. */
const TEXT = 14.5;

/**
 * Names the highlighted dots, inside the scatter plot's drawing. They can run
 * past the plot into the space beside it, which is smaller in a narrow window,
 * and on a phone the plot is smaller too. So this keeps measuring both.
 */
export function ScatterNames() {
  const picked = useHunt().picked.scatter;
  const group = useRef<SVGGElement>(null);
  const [fit, setFit] = useState<Fit>(ROOMY);

  useEffect(() => {
    const plot = group.current?.ownerSVGElement;
    const room = plot?.closest('.bp-cell');
    if (!plot || !room) return;
    const observer = new ResizeObserver(() => {
      const { left, width } = plot.getBoundingClientRect();
      if (!width) return;
      const scale = PLOT.width / width;
      const space = Math.floor((room.getBoundingClientRect().right - CLEAR - left) * scale);
      setFit({ reach: Math.min(ROOMY.reach, space), scale: Math.max(ROOMY.scale, scale) });
    });
    observer.observe(room);
    return () => observer.disconnect();
  }, []);

  return (
    <g ref={group} style={{ fontSize: TEXT * fit.scale }}>
      {nameDots(picked, fit).map(({ country, at: [x, y], anchor, lead }) => (
        <g key={country} className="bp-dot-name">
          {lead && <path d={`M${lead.map((end) => end.map((v) => v.toFixed(1)).join(' ')).join('L')}`} />}
          <text x={x.toFixed(1)} y={(y + 5 * fit.scale).toFixed(1)} textAnchor={anchor}>
            {country}
          </text>
        </g>
      ))}
    </g>
  );
}
