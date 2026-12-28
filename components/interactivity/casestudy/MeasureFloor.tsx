import { PARTICIPANTS, type Tally } from '@/content/data/interactivity/measures';
import { PlanWalls } from './plan';

const W = 1184;
const H = 266;
/** The gap people walk through in the walls between the rooms. */
const GAP = { from: 114, to: 202 };

/** A wall between two of the floor's rooms, with a gap closed by a thin door. */
function RoomWall({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path className="bp-wall-shade" d={`M9 7V${GAP.from + 9}M9 ${GAP.to + 9}V${H - 7}`} />
      <path className="bp-wall-line" d={`M0 0V${GAP.from}M0 ${GAP.to}V${H}`} />
      <path className="bp-gap-door" d={`M0 ${GAP.from}V${GAP.to}`} />
    </g>
  );
}

/**
 * The plan of one measure's floor: up to three rooms (static, no difference,
 * interactive), each as wide as its share of the people. A count of zero gets
 * no room and no number, except on the interactive side.
 */
export function MeasureFloor({ counts, label }: { counts: Tally; label: string }) {
  const perPerson = W / (counts.counted || PARTICIPANTS);
  const same = counts.static * perPerson;
  const interactive = (counts.static + counts.same) * perPerson;
  return (
    <svg viewBox={`-16 -30 ${W + 32} ${H + 46}`} className="bp-draw" role="group" aria-label={label}>
      <rect className="bp-fill-static" width={same} height={H} />
      <rect className="bp-fill-paper" x={same} width={interactive - same} height={H} />
      <rect className="bp-fill-interactive" x={interactive} width={W - interactive} height={H} />
      <PlanWalls d={`M0 0H${W}V${H}H0Z`} />
      {counts.same > 0 && <RoomWall x={same} />}
      <RoomWall x={interactive} />
      <text className="bp-num" x="16" y="53">
        {counts.static || ''}
      </text>
      <text className="bp-num" x={same + 18} y="53">
        {counts.same || ''}
      </text>
      <text className="bp-num" x={W - 18} y="53" textAnchor="end">
        {counts.interactive}
      </text>
    </svg>
  );
}
