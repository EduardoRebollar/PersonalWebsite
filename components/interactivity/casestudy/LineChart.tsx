import { lineChart } from '@/content/data/interactivity/caseStudy';
import { Reserve } from './Reserve';
import { RoomHead } from './RoomHead';
import { Wall } from './Wall';

/** Where the chart's wall stands when the page opens, in percent from the left. */
const WALL_AT = 36;

/**
 * 3. Line chart: the study's question 6, static on the left of the wall and
 * interactive on the right, with the controls of the interactive version and
 * the question itself underneath.
 */
export function LineChart() {
  const { filtering, zooming, focusing, tooltips, sorting } = lineChart;
  return (
    <section className="bp-room bp-chart" aria-labelledby="bp-line-chart">
      <RoomHead id="bp-line-chart" layout="justified" heading={lineChart.heading} text={lineChart.text} />
      <Wall
        at={WALL_AT}
        label={lineChart.wallLabel}
        stay
        className="bp-wall--chart"
        static={<b className="bp-side">{lineChart.static}</b>}
        interactive={<b className="bp-side">{lineChart.interactive}</b>}
      />
      <p className="bp-sr">{lineChart.summary}</p>
      <div className="bp-panel">
        <div className="bp-panel-all">
          <h3>{filtering.heading}</h3>
          <p>{filtering.text}</p>
          <Reserve h={44} />
        </div>
        <div>
          <h3>{zooming.heading}</h3>
          <p>{zooming.text}</p>
          <Reserve h={58} />
        </div>
        <div>
          <h3>{focusing.heading}</h3>
          <p>{focusing.text}</p>
          <Reserve h={44} />
        </div>
        <div>
          <h3>{tooltips.heading}</h3>
          <p>{tooltips.text}</p>
        </div>
        <div>
          <h3>{sorting.heading}</h3>
          <p>
            {sorting.text} <a href="#bp-control-use">{sorting.link}</a>.
          </p>
        </div>
      </div>
      <div className="bp-ask">
        <p>{lineChart.question}</p>
        <Reserve w={363} h={100} />
        <p>{lineChart.unanswered}</p>
      </div>
    </section>
  );
}
