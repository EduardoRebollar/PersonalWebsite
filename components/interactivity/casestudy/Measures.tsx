import { cn } from '@/lib/cn';
import { measuresSection } from '@/content/data/interactivity/caseStudy';
import { measures, perceivedAccuracy, tally } from '@/content/data/interactivity/measures';
import { MeasureFloor } from './MeasureFloor';
import { Reserve } from './Reserve';
import { RoomHead } from './RoomHead';

/** The measure the page opens on. */
const OPENS_ON = perceivedAccuracy;

/**
 * 4. Measures: all 17 at once, one per floor of a building, with the plan of
 * one floor above it. Survey responses favored interactive; the six outcome
 * measures, under the gap, were mixed.
 */
export function Measures() {
  const { groups, columns } = measuresSection;
  const counts = tally(OPENS_ON);
  return (
    <section className="bp-room bp-measures" aria-labelledby="bp-measures">
      <RoomHead id="bp-measures" layout="centered" heading={measuresSection.heading} text={measuresSection.text} />
      <div className="bp-measure-head">
        <h3>{OPENS_ON.name}</h3>
        <p>{measuresSection.counts(counts)}</p>
        <p className="bp-measure-def">{OPENS_ON.definition}</p>
      </div>
      <MeasureFloor counts={counts} label={measuresSection.floorLabel(OPENS_ON, counts)} />
      <div className="bp-tower">
        <Reserve h={34} />
        <div className="bp-tower-body">
          <span className="bp-tower-group bp-tower-group--survey">
            <b>{groups.survey}</b>
          </span>
          <span className="bp-tower-group bp-tower-group--outcome">
            <b>{groups.outcome}</b>
          </span>
          <ul>
            {measures.map((m, i) => {
              const t = tally(m);
              const firstOutcome = m.kind === 'outcome' && measures[i - 1]?.kind === 'survey';
              return (
                <li key={m.name} className={cn(m === OPENS_ON && 'bp-now', firstOutcome && 'bp-first-outcome')}>
                  <span>{m.name}</span>
                  <span className="bp-sr">{measuresSection.counts(t)}</span>
                  <b aria-hidden="true">{t.static}</b>
                  <b aria-hidden="true">{t.same}</b>
                  <b aria-hidden="true">{t.interactive}</b>
                </li>
              );
            })}
          </ul>
        </div>
        <Reserve h={14} />
        <div className="bp-tower-columns" aria-hidden="true">
          <span>{columns.static}</span>
          <span>{columns.same}</span>
          <span>{columns.interactive}</span>
        </div>
      </div>
      <p className="bp-fine">{measuresSection.note}</p>
    </section>
  );
}
