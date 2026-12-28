import { results, type HypothesisTest } from '@/content/data/interactivity/caseStudy';

const W = 366;
const H = 250;
const HINGE = { x: W / 2, y: 30 };
const RADIUS = 178;

/** One hypothesis test, drawn as a door in plan: static on its left, interactive on its right. */
export function ConfidenceDoor({ test }: { test: HypothesisTest }) {
  const { door } = results;
  return (
    <article className="bp-door">
      <svg viewBox={`0 0 ${W} ${H}`}>
        <rect className="bp-fill-static" width={HINGE.x} height={H} />
        <rect className="bp-fill-interactive" x={HINGE.x} width={HINGE.x} height={H} />
        <path
          className="bp-wall-line"
          d={`M${HINGE.x} 0V${HINGE.y - 4}M${HINGE.x} ${HINGE.y + RADIUS + 8}V${H}`}
        />
        <text x="12" y={H - 13}>
          {door.staticHigher}
        </text>
        <text x={W - 12} y={H - 13} textAnchor="end">
          {door.interactiveHigher}
        </text>
      </svg>
      <h3>
        {test.name}
        <small>{test.unit}</small>
      </h3>
      <p className="bp-reading">
        <b>{test.estimateText}</b>
        <span>{door.interval(test)}</span>
      </p>
    </article>
  );
}
