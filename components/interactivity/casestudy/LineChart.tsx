import { lineChart, roomAnchor } from '@/content/data/interactivity/caseStudy';
import { FIRST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import { ChartExplorer } from './ChartExplorer';
import { ChartPlot } from './ChartPlot';
import { countryLines } from './chartMath';
import { RoomHead } from './RoomHead';

/** Every value in the chart, for screen readers. */
function CoverageTable() {
  const [first] = countryLines;
  return (
    <div className="bp-sr">
      <table>
        <caption>{lineChart.summary}</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            {countryLines.map(({ country }) => (
              <th key={country} scope="col">
                {country}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {first?.values.map((_, i) => (
            <tr key={i}>
              <th scope="row">{FIRST_YEAR + i}</th>
              {countryLines.map(({ country, values }) => (
                <td key={country}>{`${values[i]}%`}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 3. Line chart: the study's question 6, static on the left of the wall and
 * interactive on the right, with the controls of the interactive version and
 * the question itself underneath.
 */
export function LineChart() {
  return (
    <section id={roomAnchor('chart')} className="bp-room bp-chart" aria-labelledby="bp-line-chart">
      <RoomHead id="bp-line-chart" layout="justified" heading={lineChart.heading} text={lineChart.text} />
      <ChartExplorer
        staticPlot={<ChartPlot version="static" lines={countryLines} />}
        table={<CoverageTable />}
      />
    </section>
  );
}
