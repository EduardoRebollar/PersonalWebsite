'use client';

import { useEffect, useRef, useState } from 'react';
import { useHunt } from './KeyHunt';
import { PLOT, WIDEST_REACH, nameDots } from './scatterMath';

/** Between a name and the edge of the chart's room, in pixels. */
const CLEAR = 10;

/**
 * Names the highlighted dots, inside the scatter plot's drawing. They can run
 * past the plot into the space beside it, which is smaller in a narrow window,
 * so this keeps measuring how far they can go.
 */
export function ScatterNames() {
  const picked = useHunt().picked.scatter;
  const group = useRef<SVGGElement>(null);
  const [reach, setReach] = useState(WIDEST_REACH);

  useEffect(() => {
    const plot = group.current?.ownerSVGElement;
    const room = plot?.closest('.bp-cell');
    if (!plot || !room) return;
    const observer = new ResizeObserver(() => {
      const { left, width } = plot.getBoundingClientRect();
      const space = (room.getBoundingClientRect().right - CLEAR - left) * (PLOT.width / width);
      setReach(Math.min(WIDEST_REACH, Math.floor(space)));
    });
    observer.observe(room);
    return () => observer.disconnect();
  }, []);

  return (
    <g ref={group}>
      {nameDots(picked, reach).map(({ country, at: [x, y], anchor, lead }) => (
        <g key={country} className="bp-dot-name">
          {lead && <path d={`M${lead.map((end) => end.map((v) => v.toFixed(1)).join(' ')).join('L')}`} />}
          <text x={x.toFixed(1)} y={(y + 5).toFixed(1)} textAnchor={anchor}>
            {country}
          </text>
        </g>
      ))}
    </g>
  );
}
