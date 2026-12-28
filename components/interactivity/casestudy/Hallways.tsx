import { results, timePerQuestion } from '@/content/data/interactivity/caseStudy';
import { PlanWalls } from './plan';

const W = 1184;
/** Both hallways are walked at the same speed, so length is time. */
const PER_SECOND = 12.3;
const HALL = 102;
const length = (seconds: number) => Math.round(seconds * PER_SECOND);

/** An open-ended hallway as long as its version's time per question. */
function Hallway({ version, y }: { version: 'static' | 'interactive'; y: number }) {
  const end = length(timePerQuestion[version]);
  const low = length(timePerQuestion.low);
  const high = length(timePerQuestion.high);
  return (
    <g transform={`translate(0 ${y})`}>
      <rect className={`bp-fill-${version}`} width={end} height={HALL} />
      {version === 'interactive' && <rect className="bp-interval" x={low} width={high - low} height={HALL} />}
      <PlanWalls d={`M${end} 0H0V${HALL}H${end}`} />
    </g>
  );
}

/** Time per question as two hallways. The pale stretch is the 95% confidence interval. */
export function Hallways() {
  const { time } = results;
  const low = length(timePerQuestion.low);
  const high = length(timePerQuestion.high);
  return (
    <div className="bp-halls">
      <div className="bp-sub">
        <h3>{time.heading}</h3>
        <p>{time.text}</p>
      </div>
      <svg viewBox={`-16 -8 ${W + 32} 286`} className="bp-draw" role="img" aria-label={time.drawingLabel}>
        <Hallway version="static" y={8} />
        <Hallway version="interactive" y={138} />
        <path className="bp-dimension" d={`M${low} 260H${high}M${low} 252V268M${high} 252V268`} />
        <text x={low - 16} y="266" textAnchor="end">
          {time.interval}
        </text>
        <text className="bp-clock" x={length(timePerQuestion.static) + 26} y="67">
          {time.clock(timePerQuestion.static)}
        </text>
        <text className="bp-clock" x={high + 26} y="197">
          {time.clock(timePerQuestion.interactive, true)}
        </text>
      </svg>
      <div className="bp-row">
        <p>{time.note}</p>
      </div>
    </div>
  );
}
