import { verdict } from '@/content/data/interactivity/caseStudy';
import { PARTICIPANTS, saidItHelped } from '@/content/data/interactivity/measures';
import { CrossWall, PlanWalls } from './plan';
import { Reserve } from './Reserve';

const W = 1184;
const H = 306;

/** What people said about their accuracy: 4 in one room, 20 in the other. */
export function Verdict() {
  const helped = (saidItHelped.unsaid / PARTICIPANTS) * W;
  return (
    <div className="bp-verdict">
      <header>
        <h2 id="bp-conclusions">{verdict.heading}</h2>
        <Reserve w={340} h={50} />
      </header>
      <svg viewBox={`-16 -16 ${W + 32} ${H + 32}`} className="bp-draw" role="img" aria-label={verdict.drawingLabel}>
        <rect className="bp-fill-paper" width={helped} height={H} />
        <rect className="bp-fill-interactive" x={helped} width={W - helped} height={H} />
        <PlanWalls d={`M0 0H${W}V${H}H0Z`} />
        <CrossWall x={helped} h={H} />
        <text className="bp-num" x="18" y="58">
          {saidItHelped.unsaid}
        </text>
        <text x="18" y="84">
          {verdict.captions.unsaid}
        </text>
        <text className="bp-num" x={helped + 24} y="58">
          {saidItHelped.total}
        </text>
        <text x={helped + 24} y="84">
          {verdict.captions.saidItHelped}
        </text>
      </svg>
      <p className="bp-fine">{verdict.filledSaid}</p>
    </div>
  );
}
