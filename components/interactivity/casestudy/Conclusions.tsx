import { credit, links, roomAnchor, titlePlate } from '@/content/data/interactivity/caseStudy';
import { Affordance } from './Affordance';
import { Documents } from './Documents';
import { newTab } from './newTab';
import { Notes } from './Notes';
import { Verdict } from './Verdict';

/**
 * 7. Conclusions: what people said against what they scored, why controls need
 * to look like controls, the limits of the study, its documents, the credit for
 * the chart data (the project repo's README asks for it) and the title plate.
 */
export function Conclusions() {
  return (
    <section id={roomAnchor('exit')} className="bp-room" aria-labelledby="bp-conclusions">
      <Verdict />
      <Affordance />
      <Notes />
      <Documents />
      <p className="bp-credit">
        {credit.before}
        <a href={links.chartData} {...newTab}>
          {credit.source}
        </a>
        {credit.after}
      </p>
      <dl className="bp-plate">
        {titlePlate.map(({ term, value }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
