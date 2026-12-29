import { results, timePerQuestion } from '@/content/data/interactivity/caseStudy';
import { HALL, PERSON_SIZE, TOP, WIDTH, clockAt, lengthOf, placeAt, type Version } from './hallPlan';
import { HallWalk } from './HallWalk';
import { Person } from './People';
import { PlanWalls } from './plan';
import { placeTransform } from './stride';

const LOW = lengthOf(timePerQuestion.low);
const HIGH = lengthOf(timePerQuestion.high);
/** When both have arrived. */
const END = timePerQuestion.interactive;
/** Each version's clock stands clear of its hallway, and of the interval. */
const CLOCK_AT = { static: lengthOf(timePerQuestion.static) + 26, interactive: HIGH + 26 } as const;
/** The same person twice, so only the time differs. */
const WALKER = 9;

/** An open-ended hallway as long as its version's time per question. */
function Hallway({ version }: { version: Version }) {
  const end = lengthOf(timePerQuestion[version]);
  return (
    <g transform={`translate(0 ${TOP[version]})`}>
      <rect className={`bp-fill-${version}`} width={end} height={HALL} />
      {version === 'interactive' && <rect className="bp-interval" x={LOW} width={HIGH - LOW} height={HALL} />}
      <PlanWalls d={`M${end} 0H0V${HALL}H${end}`} />
      <text className="bp-clock" x={CLOCK_AT[version]} y="59">
        {clockAt(version, END)}
      </text>
    </g>
  );
}

function Walker({ version }: { version: Version }) {
  return (
    <Person
      k={WALKER}
      on={version === 'interactive'}
      transform={placeTransform(placeAt(version, END), PERSON_SIZE)}
    />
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
        <svg viewBox={`-16 -8 ${WIDTH + 32} 286`} className="bp-draw" role="img" aria-label={time.drawingLabel}>
          <Hallway version="static" />
          <Hallway version="interactive" />
          <path className="bp-dimension" d={`M${LOW} 260H${HIGH}M${LOW} 252V268M${HIGH} 252V268`} />
          <text x={LOW - 16} y="266" textAnchor="end">
            {time.interval}
          </text>
          <Walker version="static" />
          <Walker version="interactive" />
        </svg>
      </HallWalk>
    </div>
  );
}
