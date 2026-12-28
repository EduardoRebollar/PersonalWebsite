import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { controls, controlUse } from '@/content/data/interactivity/caseStudy';
import { Reserve } from './Reserve';
import { RoomHead } from './RoomHead';

/** One of the study's charts: its question, the chart, and what's under it. */
function ChartCell({ question, about, children }: { question: string; about: string; children: ReactNode }) {
  return (
    <article className="bp-cell">
      <h3>
        {question}
        <small>{about}</small>
      </h3>
      {children}
    </article>
  );
}

/** What a color key says under its swatches while nobody has found out that it's a control. */
function KeyUnit() {
  return (
    <div className="bp-key">
      <Reserve h={48} />
      <p>{controlUse.key.unit}</p>
    </div>
  );
}

/**
 * 6. Control use: the study's other four charts, where most participants missed
 * the three controls built into the color keys, and a schedule of how many
 * people used each control.
 */
export function ControlUse() {
  const { score, bars, heatmap, scatter, map, schedule } = controlUse;
  return (
    <section className="bp-room" aria-labelledby="bp-control-use">
      <RoomHead id="bp-control-use" heading={controlUse.heading} text={controlUse.text} />
      <div className="bp-row bp-score">
        <p>
          <b>{score.count(0)}</b> {score.none}
        </p>
      </div>
      <div className="bp-cells">
        <ChartCell question={bars.question} about={bars.about}>
          <p className="bp-sr">{bars.label}</p>
          <div className="bp-plot">
            <Reserve h={422} />
          </div>
          <div className="bp-switch">
            <p>{bars.used}</p>
          </div>
        </ChartCell>
        <ChartCell question={heatmap.question} about={heatmap.about}>
          <p className="bp-sr">{heatmap.label}</p>
          <div className="bp-plot">
            <Reserve h={316} />
          </div>
          <KeyUnit />
          <div className="bp-switch">
            <p>{heatmap.used}</p>
          </div>
        </ChartCell>
        <ChartCell question={scatter.question} about={scatter.about}>
          <p className="bp-sr">{scatter.label}</p>
          <div className="bp-plot">
            <Reserve h={316} />
          </div>
          <KeyUnit />
        </ChartCell>
        <ChartCell question={map.question} about={map.about}>
          <p className="bp-sr">{map.label}</p>
          <div className="bp-plot">
            <Reserve h={316} />
          </div>
          <KeyUnit />
          <Reserve h={30} />
        </ChartCell>
      </div>
      <div className="bp-schedule">
        <div className="bp-sub">
          <h3>{schedule.heading}</h3>
          <p>{schedule.text}</p>
        </div>
        <ul>
          {controls.map((c) => (
            <li key={c.name} className={cn(c.inKey && 'bp-in-key')}>
              <span>
                {c.name}
                <small>{c.chart}</small>
              </span>
              <span className="bp-sr">{schedule.rowLabel(c.usedBy)}</span>
              <b aria-hidden="true">{c.usedBy}</b>
            </li>
          ))}
        </ul>
        <p className="bp-fine">{schedule.note}</p>
      </div>
    </section>
  );
}
