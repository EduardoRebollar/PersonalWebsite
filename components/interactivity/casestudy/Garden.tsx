'use client';

import type { CSSProperties } from 'react';
import { Arrive } from './Arrive';
import { SHARE } from './scrollTrigger';

/* =============================================================================
   Outside the last door: a path between some trees, seen from above, down to
   the pavement. Drawn 1440px wide and never scaled, so the path always meets
   the door. A narrower window crops it from the sides, and a wider one shows
   the lawn, the pavement and a few more trees running on past the design.
   A client file for the same reason as People.tsx: the trees are worked out from
   a few numbers, so there's no need to send every leaf twice.
   ========================================================================== */

const WIDTH = 1440;
const HEIGHT = 300;
/** Where the lawn stops and the pavement starts. */
const CURB = 170;
const PATH = { left: 664, right: 776 } as const;
const WEST = -2000;
const EAST = WIDTH - WEST;
const PAVING = 80;
/** No joints in the pavement here: the closing links stand on it. */
const CLEAR = { from: 460, to: 980 } as const;

type Tree = readonly [x: number, y: number, radius: number];
/** The design's ten, from left to right. */
const TREES: readonly Tree[] = [
  [118, 74, 44],
  [214, 118, 30],
  [322, 62, 52],
  [440, 112, 36],
  [544, 58, 26],
  [884, 100, 30],
  [968, 58, 46],
  [1088, 114, 34],
  [1196, 66, 54],
  [1326, 104, 40],
];
/** More of them past the edges of the design, nearest first, for windows up to about 2500px. */
const TREES_WEST: readonly Tree[] = [[-62, 102, 36], [-172, 64, 50], [-292, 114, 32], [-402, 70, 45], [-518, 106, 36]];
const TREES_EAST: readonly Tree[] = [[1508, 62, 48], [1618, 112, 32], [1734, 68, 52], [1852, 108, 36], [1960, 62, 42]];

/** `turn` gives each tree its own outline, and its place in the order they're drawn in. */
const trees = [
  ...TREES.map((tree, i) => ({ tree, turn: i })),
  ...TREES_WEST.map((tree, i) => ({ tree, turn: -1 - i })),
  ...TREES_EAST.map((tree, i) => ({ tree, turn: TREES.length + i })),
];

const each = (n: number, draw: (i: number) => string): string => Array.from({ length: n }, (_, i) => draw(i)).join('');
const around = (distance: number, angle: number): string =>
  `${(distance * Math.cos(angle)).toFixed(1)} ${(distance * Math.sin(angle)).toFixed(1)}`;

/** The outline of the leaves: a ring of uneven scallops. */
function canopy(radius: number, turn: number): string {
  const scallops = Math.round(radius / 3.4) + 4;
  const at = (i: number, reach: number) => around(radius * reach, (i / scallops) * Math.PI * 2 + turn);
  const scallop = (i: number) => `Q${at(i + 0.5, 1.13 + 0.05 * Math.sin(i * 2.3 + turn))} ${at(i + 1, 0.88)}`;
  return `M${at(0, 0.88)}${each(scallops, scallop)}Z`;
}

/** Seven branches from the trunk, each with two twigs. */
function branches(radius: number, turn: number): string {
  return each(7, (i) => {
    const angle = (i / 7) * Math.PI * 2 + turn * 1.7;
    const at = (reach: number, aside: number) => around(radius * reach, angle + aside);
    return `M0 0L${at(0.7, 0)}M${at(0.36, 0)}L${at(0.62, 0.34)}M${at(0.46, 0)}L${at(0.68, -0.28)}`;
  });
}

const steps = each(6, (i) => `M${PATH.left} ${28 + i * 28}H${PATH.right}`);
const joints = each((EAST - WEST) / PAVING, (i) => {
  const x = WEST + i * PAVING;
  return x > CLEAR.from && x < CLEAR.to ? '' : `M${x} ${CURB}V${HEIGHT}`;
});

export function Garden() {
  return (
    <Arrive share={SHARE.garden} className="bp-garden">
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <path
          className="bp-pavement"
          d={`M${PATH.left} 0H${PATH.right}V${CURB}H${EAST}V${HEIGHT}H${WEST}V${CURB}H${PATH.left}Z`}
        />
        <path className="bp-joints" d={steps + joints} />
        <path
          className="bp-curb"
          d={`M${WEST} ${CURB}H${PATH.left}V0M${PATH.right} 0V${CURB}H${EAST}`}
        />
        {trees.map(({ tree: [x, y, radius], turn }) => {
          const leaves = canopy(radius, turn);
          return (
            <g
              key={turn}
              transform={`translate(${x} ${y})`}
              style={{ '--wait': `${(Math.abs(turn) * 0.16).toFixed(2)}s` } as CSSProperties}
            >
              <path className="bp-tree-shade" d={leaves} transform="translate(9 9)" />
              <path className="bp-tree" pathLength="1" d={leaves} />
              <path className="bp-twigs" pathLength="1" d={branches(radius, turn)} />
            </g>
          );
        })}
      </svg>
    </Arrive>
  );
}
