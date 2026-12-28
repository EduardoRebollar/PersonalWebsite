import { studyDesign } from '@/content/data/interactivity/caseStudy';
import { PlanWalls } from './plan';
import { RoomHead } from './RoomHead';

/** The plan: two rooms with an opening in the wall between them. */
const W = 1184;
const H = 440;
const OPENING = { from: 140, to: 286 };
const WALLS = `M0 0H${W}V${H}H0ZM${W / 2} 0V${OPENING.from}M${W / 2} ${OPENING.to}V${H}`;

/** 2. Study design: everyone used both versions, half of them starting with each. */
export function StudyDesign() {
  return (
    <section className="bp-room" aria-labelledby="bp-study-design">
      <RoomHead id="bp-study-design" heading={studyDesign.heading} text={studyDesign.text} />
      <svg
        viewBox={`-16 -16 ${W + 32} ${H + 32}`}
        className="bp-draw"
        role="img"
        aria-label={studyDesign.drawingLabel}
      >
        <rect className="bp-fill-static" width={W / 2} height={H} />
        <rect className="bp-fill-interactive" x={W / 2} width={W / 2} height={H} />
        <PlanWalls d={WALLS} />
      </svg>
      <div className="bp-row">
        <p>
          <strong>{studyDesign.first.lead}</strong> {studyDesign.first.text}
        </p>
      </div>
    </section>
  );
}
