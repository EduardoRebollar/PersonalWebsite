import { results, timePerQuestion } from '@/content/data/interactivity/caseStudy';
import { PLANS, clockAt, lengthOf, placeAt, type Version } from './hallPlan';
import { HallWalk } from './HallWalk';
import { LAYOUTS, type Layout } from './layout';
import { Person } from './People';
import { PlanWalls } from './plan';
import { placeTransform } from './stride';

/** When both have arrived. */
const END = timePerQuestion.interactive;
/** The same person twice, so only the time differs. */
const WALKER = 9;
/** Between the end of a hallway, or of the interval, and what's written beside it. */
const BESIDE = 26;

const VERSIONS: readonly Version[] = ['static', 'interactive'];

/** The 95% confidence interval, as a stretch of hallway. */
const intervalIn = (layout: Layout) => ({
  low: lengthOf(timePerQuestion.low, layout),
  high: lengthOf(timePerQuestion.high, layout),
});

/** Beside a hallway its clock stands clear of the interval too. Over it, it starts where the hallway does. */
function clockPlace(version: Version, layout: Layout): { x: number; y: number } {
  if (layout === 'narrow') return { x: -7, y: -20 };
  const end = version === 'static' ? lengthOf(timePerQuestion.static, layout) : intervalIn(layout).high;
  return { x: end + BESIDE, y: 59 };
}

/** An open-ended hallway as long as its version's time per question. */
function Hallway({ version, layout }: { version: Version; layout: Layout }) {
  const { hall, top } = PLANS[layout];
  const { low, high } = intervalIn(layout);
  const end = lengthOf(timePerQuestion[version], layout);
  return (
    <g transform={`translate(0 ${top[version]})`}>
      <rect className={`bp-fill-${version}`} width={end} height={hall} />
      {version === 'interactive' && <rect className="bp-interval" x={low} width={high - low} height={hall} />}
      <PlanWalls d={`M${end} 0H0V${hall}H${end}`} />
      <text className="bp-clock" {...clockPlace(version, layout)}>
        {clockAt(version, END)}
      </text>
    </g>
  );
}

/** Both hallways with the people in them, and the interval under the lower one. */
function HallPlan({ layout }: { layout: Layout }) {
  const { time } = results;
  const { width, height, hall, top, personSize } = PLANS[layout];
  const { low, high } = intervalIn(layout);
  const under = top.interactive + hall + 20;
  const isWide = layout === 'wide';
  return (
    <svg
      viewBox={`-16 -8 ${width + 32} ${height + 8}`}
      className={`bp-draw bp-when-${layout}`}
      role="img"
      aria-label={time.drawingLabel}
    >
      {VERSIONS.map((version) => (
        <Hallway key={version} version={version} layout={layout} />
      ))}
      <path className="bp-dimension" d={`M${low} ${under}H${high}M${low} ${under - 8}V${under + 8}M${high} ${under - 8}V${under + 8}`} />
      <text x={isWide ? low - 16 : high + 1} y={under + (isWide ? 6 : 48)} textAnchor="end">
        {time.interval}
      </text>
      {VERSIONS.map((version) => (
        <Person
          key={version}
          k={WALKER}
          on={version === 'interactive'}
          transform={placeTransform(placeAt(version, END, layout), personSize)}
        />
      ))}
    </svg>
  );
}

/**
 * Time per question as two hallways, walked at the same speed, so the longer
 * one takes longer. The pale stretch is the 95% confidence interval.
 */
export function Hallways() {
  const { time } = results;
  return (
    <div className="bp-halls">
      <div className="bp-sub">
        <h3>{time.heading}</h3>
        <p>{time.text}</p>
      </div>
      <HallWalk>
        {LAYOUTS.map((layout) => (
          <HallPlan key={layout} layout={layout} />
        ))}
      </HallWalk>
    </div>
  );
}
